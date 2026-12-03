import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DateTime } from 'luxon'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AvailabilityRule } from '../src/availability/availability-rule.entity.js'
import { User } from '../src/users/user.entity.js'

const ZONE = 'Europe/Bratislava'

/** The whole public booking flow over HTTP, against the real app and a real Postgres. */
describe('public booking API', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  // Two days ahead: inside the default 14-day horizon and past the 2-hour notice.
  const day = DateTime.now().setZone(ZONE).plus({ days: 2 }).startOf('day')
  const at = (hour: number, minute = 0) =>
    day.set({ hour, minute }).toUTC().toISO({ suppressMilliseconds: false }) as string

  const api = () => request(app.getHttpServer())
  const listSlots = () =>
    api()
      .get('/public/users/owner/slots')
      .query({ from: day.toUTC().toISO(), to: day.plus({ days: 1 }).toUTC().toISO() })
  const book = (startsAt: string, extra: Record<string, unknown> = {}) =>
    api()
      .post('/public/users/owner/bookings')
      .send({ startsAt, guestName: 'Jana', guestEmail: 'jana@example.com', ...extra })

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    // ConfigModule reads the environment when AppModule is imported, so import it afterwards.
    process.env.DATABASE_URL = container.getConnectionUri()
    process.env.LOG_LEVEL = 'silent'
    const { AppModule } = await import('../src/app.module.js')

    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    await app.init() // runs the migrations
    dataSource = app.get(DataSource)
  }, 120_000)

  afterAll(async () => {
    await app?.close()
    await container?.stop()
  })

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users CASCADE')
    const owner = await dataSource.getRepository(User).save({
      email: 'owner@example.com',
      name: 'Owner',
      slug: 'owner',
      timezone: ZONE,
      slotDurationMinutes: 30,
    })
    await dataSource.getRepository(AvailabilityRule).insert(
      [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
        userId: owner.id,
        weekday,
        startTime: '09:00',
        endTime: '12:00',
      })),
    )
  })

  describe('GET /public/users/:slug', () => {
    it("returns the owner's public profile", async () => {
      const res = await api().get('/public/users/owner').expect(200)
      expect(res.body).toEqual({
        name: 'Owner',
        slug: 'owner',
        timezone: ZONE,
        slotDurationMinutes: 30,
      })
    })

    it('returns 404 for an unknown slug', async () => {
      await api().get('/public/users/nobody').expect(404)
      await api()
        .get('/public/users/nobody/slots')
        .query({ from: at(0), to: at(23) })
        .expect(404)
    })
  })

  describe('GET /public/users/:slug/slots', () => {
    it("lists the day's slots in UTC", async () => {
      const res = await listSlots().expect(200)
      expect(res.body).toHaveLength(6)
      expect(res.body[0]).toEqual({ startsAt: at(9), endsAt: at(9, 30) })
    })

    it('rejects a range that is reversed, too long or has no offset', async () => {
      await api()
        .get('/public/users/owner/slots')
        .query({ from: at(12), to: at(9) })
        .expect(400)
      await api()
        .get('/public/users/owner/slots')
        .query({ from: at(9), to: day.plus({ days: 40 }).toUTC().toISO() })
        .expect(400)
      await api()
        .get('/public/users/owner/slots')
        .query({ from: '2030-01-07T09:00:00', to: '2030-01-08T09:00:00' })
        .expect(400)
    })
  })

  describe('POST /public/users/:slug/bookings', () => {
    it('books a free slot, which then disappears from the list', async () => {
      const res = await book(at(10)).expect(201)
      expect(res.body).toEqual({
        id: expect.any(String),
        cancelToken: expect.any(String),
        startsAt: at(10),
        endsAt: at(10, 30),
      })

      const slots = await listSlots().expect(200)
      expect(slots.body.map((s: { startsAt: string }) => s.startsAt)).not.toContain(at(10))
      expect(slots.body).toHaveLength(5)
    })

    it('accepts the start time with a local offset', async () => {
      const local = day.set({ hour: 10 }).toISO() as string // e.g. ...T10:00:00.000+01:00
      const res = await book(local).expect(201)
      expect(res.body.startsAt).toBe(at(10))
    })

    it('returns 409 when the slot is already booked', async () => {
      await book(at(10)).expect(201)
      await book(at(10), { guestEmail: 'other@example.com' }).expect(409)
    })

    it('lets only one of several concurrent requests for the same slot win', async () => {
      const responses = await Promise.all(Array.from({ length: 5 }, () => book(at(11))))
      const statuses = responses.map((r) => r.status).sort()
      expect(statuses).toEqual([201, 409, 409, 409, 409])
    })

    it('rejects a time that is not a slot of the availability', async () => {
      await book(at(10, 10)).expect(400) // off the 30-minute grid
      await book(at(13)).expect(400) // outside 09:00–12:00
      await book(DateTime.now().minus({ days: 1 }).toUTC().toISO() as string).expect(400)
    })

    it('validates the request body', async () => {
      await book(at(10), { guestEmail: 'not-an-email' }).expect(400)
      await book(at(10), { guestName: '   ' }).expect(400)
      await book(at(10), { isAdmin: true }).expect(400)
      await api()
        .post('/public/users/owner/bookings')
        .send({ guestName: 'Jana', guestEmail: 'jana@example.com' })
        .expect(400)
    })

    it('returns 404 for an unknown slug', async () => {
      await api()
        .post('/public/users/nobody/bookings')
        .send({ startsAt: at(10), guestName: 'Jana', guestEmail: 'jana@example.com' })
        .expect(404)
    })
  })
})
