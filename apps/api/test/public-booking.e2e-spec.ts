import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DateTime } from 'luxon'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { AvailabilityRule } from '../src/availability/availability-rule.entity.js'
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { User } from '../src/users/user.entity.js'
import { INTERNAL_KEY, setTestEnv } from './support/test-env.js'

const ZONE = 'Europe/Bratislava'

/** The whole public booking flow over HTTP, against the real app and a real Postgres. */
describe('public booking API', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  // Two days ahead: inside the default 60-day horizon and past the 2-hour notice.
  const day = DateTime.now().setZone(ZONE).plus({ days: 2 }).startOf('day')
  const at = (hour: number, minute = 0) =>
    day.set({ hour, minute }).toUTC().toISO({ suppressMilliseconds: false }) as string

  /** Requests as the web server sends them: with the internal key. */
  const api = () => {
    const server = request(app.getHttpServer())
    return {
      get: (path: string) => server.get(path).set(INTERNAL_KEY_HEADER, INTERNAL_KEY),
      post: (path: string) => server.post(path).set(INTERNAL_KEY_HEADER, INTERNAL_KEY),
    }
  }
  /** Requests from anyone else, e.g. calling the API directly. */
  const outsider = () => request(app.getHttpServer())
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
    setTestEnv(container.getConnectionUri())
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
        locationKind: null,
        bookingHorizonDays: 60,
      })
    })

    it('says how the owner meets, but keeps the call link private', async () => {
      await dataSource
        .getRepository(User)
        .update(
          { slug: 'owner' },
          { locationKind: 'video', locationDetails: 'https://meet.example.com/secret' },
        )
      const res = await api().get('/public/users/owner').expect(200)
      expect(res.body.locationKind).toBe('video')
      expect(JSON.stringify(res.body)).not.toContain('meet.example.com')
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

    it('accepts a range of six weeks, enough for a padded month', async () => {
      await api()
        .get('/public/users/owner/slots')
        // Exactly 42 × 24 hours, also when a DST change falls inside the range.
        .query({ from: at(0), to: day.toUTC().plus({ days: 42 }).toISO() })
        .expect(200)
    })

    it('rejects a range that is reversed, too long or has no offset', async () => {
      await api()
        .get('/public/users/owner/slots')
        .query({ from: at(12), to: at(9) })
        .expect(400)
      await api()
        .get('/public/users/owner/slots')
        .query({ from: at(9), to: day.plus({ days: 43 }).toUTC().toISO() })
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
        // No RESEND_API_KEY in the tests: emails are only logged.
        confirmationEmailed: false,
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
      const statuses = responses.map((r) => r.status)
      expect(statuses.filter((s) => s === 201)).toHaveLength(1)
      // Concurrent conflicting inserts can deadlock in Postgres's GiST exclusion check
      // (SQLSTATE 40P01), so a loser may get 500 instead of 409. Rare and accepted.
      for (const status of statuses.filter((s) => s !== 201)) expect([409, 500]).toContain(status)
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

  describe("owner's booking rules", () => {
    const setRules = (rules: Partial<User>) =>
      dataSource.getRepository(User).update({ slug: 'owner' }, rules)
    const slotsOn = (date: DateTime) =>
      api()
        .get('/public/users/owner/slots')
        .query({ from: date.toUTC().toISO(), to: date.plus({ days: 1 }).toUTC().toISO() })

    it('offers and books nothing beyond the horizon', async () => {
      const later = day.plus({ days: 8 }) // 10 days ahead
      expect((await slotsOn(later).expect(200)).body).toHaveLength(6)

      await setRules({ bookingHorizonDays: 7 })
      expect((await slotsOn(later).expect(200)).body).toEqual([])
      await book(later.set({ hour: 10 }).toUTC().toISO() as string).expect(400)
    })

    it('offers and books nothing sooner than the minimum notice', async () => {
      // Tomorrow's slots all start less than two days from now.
      const tomorrow = day.minus({ days: 1 })
      await setRules({ minNoticeMinutes: 2880 })
      expect((await slotsOn(tomorrow).expect(200)).body).toEqual([])
      await book(tomorrow.set({ hour: 10 }).toUTC().toISO() as string).expect(400)
    })
  })

  describe('internal key and rate limits', () => {
    const invalidBookingFrom = (ip?: string) => {
      const req = api().post('/public/users/owner/bookings')
      if (ip) req.set(CLIENT_IP_HEADER, ip)
      return req.send({ startsAt: at(10), guestName: 'Jana', guestEmail: 'not-an-email' })
    }

    it('rejects requests without the internal key or with a wrong one', async () => {
      await outsider().get('/public/users/owner').expect(401)
      await outsider().get('/public/users/owner').set(INTERNAL_KEY_HEADER, 'wrong').expect(401)
    })

    it('keeps /health open for the host', async () => {
      await outsider().get('/health').expect(200)
    })

    it('keeps /health/live open for the host and the uptime pinger', async () => {
      await outsider().get('/health/live').expect(200, { status: 'ok' })
    })

    it('limits bookings to 5 per minute for each guest IP', async () => {
      for (let i = 0; i < 5; i++) await invalidBookingFrom('203.0.113.1').expect(400)
      await invalidBookingFrom('203.0.113.1').expect(429)
      // Another guest has its own limit.
      await invalidBookingFrom('203.0.113.2').expect(400)
    })

    it('counts IPv6 guests by their /64 network', async () => {
      for (let i = 1; i <= 5; i++) await invalidBookingFrom(`2001:db8:1:2::${i}`).expect(400)
      await invalidBookingFrom('2001:db8:1:2::99').expect(429)
      await invalidBookingFrom('2001:db8:1:3::1').expect(400)
    })

    it("does not limit the web server's own requests (no guest IP)", async () => {
      for (let i = 0; i < 7; i++) await invalidBookingFrom().expect(400)
    })
  })
})
