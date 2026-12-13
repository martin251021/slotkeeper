import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DateTime } from 'luxon'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AvailabilityRule } from '../src/availability/availability-rule.entity.js'
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { DEMO_USER } from '../src/demo/demo-data.js'
import { type Email, Mailer } from '../src/mail/mailer.js'
import { User } from '../src/users/user.entity.js'
import { INTERNAL_KEY, ownerToken, setTestEnv } from './support/test-env.js'

const ZONE = 'Europe/Bratislava'
const WEB_URL = 'https://slotkeeper.test'

/** Emails about bookings: who gets which one, against the real app with a recording mailer. */
describe('booking emails', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource
  const sent: Email[] = []
  const mailer = {
    send: vi.fn(async (email: Email) => {
      sent.push(email)
      return true
    }),
  }

  // Two days ahead, 10:00 in the owner's zone: a slot of the availability below.
  const startsAt = DateTime.now().setZone(ZONE).plus({ days: 2 }).set({ hour: 10 }).startOf('hour')
  const START = startsAt.toUTC().toISO() as string

  /** A fresh guest IP per request keeps the booking rate limit out of the way. */
  let guestIp = 0
  const book = (body: Record<string, unknown> = {}, slug = 'owner') =>
    request(app.getHttpServer())
      .post(`/public/users/${slug}/bookings`)
      .set({ [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: `10.1.0.${++guestIp}` })
      .send({ startsAt: START, guestName: 'Jana', guestEmail: 'jana@example.com', ...body })

  const addOwner = async (fields: Partial<User>) => {
    const owner = await dataSource.getRepository(User).save({
      name: 'Owner',
      timezone: ZONE,
      slotDurationMinutes: 30,
      ...fields,
    } as User)
    await dataSource.getRepository(AvailabilityRule).insert(
      [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        userId: owner.id,
        weekday,
        startTime: '09:00',
        endTime: '12:00',
      })),
    )
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    setTestEnv(container.getConnectionUri(), {
      RESEND_API_KEY: 're_test',
      MAIL_FROM: 'Slotkeeper <noreply@slotkeeper.test>',
      WEB_URL,
    })
    const { AppModule } = await import('../src/app.module.js')
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer)
      .useValue(mailer)
      .compile()
    app = moduleRef.createNestApplication()
    await app.init()
    dataSource = app.get(DataSource)
  }, 120_000)

  afterAll(async () => {
    await app?.close()
    await container?.stop()
  })

  beforeEach(async () => {
    sent.length = 0
    mailer.send.mockClear()
    await dataSource.query('TRUNCATE users CASCADE')
    // The owner of ownerToken(): sub user_owner.
    await addOwner({ slug: 'owner', email: 'owner@example.com', authProviderId: 'user_owner' })
  })

  it("confirms to the guest in the guest's time zone and tells the owner", async () => {
    const res = await book({ guestTimezone: 'America/New_York' }).expect(201)
    expect(res.body.confirmationEmailed).toBe(true)

    const [{ guest_timezone }] = await dataSource.query('SELECT guest_timezone FROM bookings')
    expect(guest_timezone).toBe('America/New_York')

    const toGuest = sent.find((e) => e.to === 'jana@example.com')
    const toOwner = sent.find((e) => e.to === 'owner@example.com')
    expect(sent).toHaveLength(2)

    const nyTime = startsAt.setZone('America/New_York').toFormat('HH:mm')
    expect(toGuest).toMatchObject({
      id: `booking-confirmed/${res.body.id}`,
      replyTo: 'owner@example.com',
    })
    expect(toGuest?.text).toContain(`${nyTime}–`)
    expect(toGuest?.text).toContain('(America/New_York)')
    expect(toGuest?.text).toContain(`${WEB_URL}/bookings/${res.body.cancelToken}`)

    expect(toOwner).toMatchObject({ id: `new-booking/${res.body.id}`, replyTo: 'jana@example.com' })
    expect(toOwner?.text).toContain('10:00–10:30 (Europe/Bratislava)')
  })

  it("uses the owner's time zone when the browser sent none", async () => {
    await book().expect(201)
    const toGuest = sent.find((e) => e.to === 'jana@example.com')
    expect(toGuest?.text).toContain('10:00–10:30 (Europe/Bratislava)')
  })

  it("books with a time zone the server does not know, using the owner's", async () => {
    await book({ guestTimezone: 'Etc/Unknown' }).expect(201)

    const [{ guest_timezone }] = await dataSource.query('SELECT guest_timezone FROM bookings')
    expect(guest_timezone).toBeNull()
    const toGuest = sent.find((e) => e.to === 'jana@example.com')
    expect(toGuest?.text).toContain('10:00–10:30 (Europe/Bratislava)')
  })

  it('keeps the booking when the email fails', async () => {
    mailer.send.mockResolvedValueOnce(false)
    const res = await book().expect(201)
    expect(res.body.confirmationEmailed).toBe(false)
  })

  it('sends nothing for the demo calendar, where anyone can enter any address', async () => {
    await addOwner({ ...DEMO_USER })
    const res = await book({}, DEMO_USER.slug).expect(201)
    expect(res.body.confirmationEmailed).toBe(false)
    expect(mailer.send).not.toHaveBeenCalled()
  })

  it('tells the owner once when the guest cancels', async () => {
    const { body } = await book().expect(201)
    sent.length = 0

    const cancel = () =>
      request(app.getHttpServer())
        .post(`/public/bookings/${body.cancelToken}/cancel`)
        .set({ [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: '10.1.1.1' })
    await cancel().expect(200)
    await cancel().expect(200) // already cancelled: changes nothing, sends nothing

    expect(sent).toHaveLength(2)
    expect(sent).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: `cancelled-by-guest/${body.id}`, to: 'owner@example.com' }),
        expect.objectContaining({
          id: `guest-cancellation-receipt/${body.id}`,
          to: 'jana@example.com',
        }),
      ]),
    )
  })

  it('tells the guest when the owner cancels', async () => {
    const { body } = await book({ guestTimezone: 'Asia/Tokyo' }).expect(201)
    sent.length = 0

    await request(app.getHttpServer())
      .post(`/me/bookings/${body.id}/cancel`)
      .set({ [INTERNAL_KEY_HEADER]: INTERNAL_KEY, authorization: `Bearer ${ownerToken()}` })
      .expect(200)

    expect(sent).toHaveLength(2)
    const toGuest = sent.find((e) => e.to === 'jana@example.com')
    expect(toGuest).toMatchObject({
      id: `cancelled-by-owner/${body.id}`,
      replyTo: 'owner@example.com',
    })
    expect(toGuest?.text).toContain('(Asia/Tokyo)')
    expect(toGuest?.text).toContain(`${WEB_URL}/u/owner`)
    expect(sent.find((e) => e.to === 'owner@example.com')).toMatchObject({
      id: `owner-cancellation-receipt/${body.id}`,
    })
  })

  it('cancels in the calendars the same event the booking added', async () => {
    const { body } = await book().expect(201)
    const added = sent.map((e) => e.attachments?.[0]?.content ?? '')
    sent.length = 0

    await request(app.getHttpServer())
      .post(`/public/bookings/${body.cancelToken}/cancel`)
      .set({ [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: '10.1.1.2' })
      .expect(200)
    const removed = sent.map((e) => e.attachments?.[0]?.content ?? '')

    const uid = `UID:${body.id}@slotkeeper.test`
    expect(added).toHaveLength(2)
    expect(removed).toHaveLength(2)
    for (const ics of added) {
      expect(ics).toContain('METHOD:REQUEST')
      expect(ics).toContain(uid)
    }
    for (const ics of removed) {
      expect(ics).toContain('METHOD:CANCEL')
      expect(ics).toContain(uid)
    }
  })
})
