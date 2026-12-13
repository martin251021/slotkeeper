import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { INTERNAL_KEY, ownerToken, setTestEnv } from './support/test-env.js'

const HOUR = 3_600_000
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000'

/** Cancelling bookings: by the owner (signed in) and by the guest (cancel token). */
describe('booking cancellation', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  const server = () => request(app.getHttpServer())
  const asOwner = (token = ownerToken()) => {
    const auth = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, authorization: `Bearer ${token}` }
    return {
      list: (scope = 'upcoming') => server().get(`/me/bookings?scope=${scope}`).set(auth),
      cancel: (id: string) => server().post(`/me/bookings/${id}/cancel`).set(auth),
      onboard: async (slug: string): Promise<string> => {
        await server()
          .put('/me')
          .set(auth)
          .send({ name: 'Jana', slug, timezone: 'Europe/Prague', slotDurationMinutes: 30 })
          .expect(200)
        // Every day, all day, so that there are always free slots.
        const allDay = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
          weekday,
          startTime: '00:00',
          endTime: '24:00',
        }))
        await server().put('/me/availability').set(auth).send({ rules: allDay }).expect(200)
        const [{ id }] = await dataSource.query('SELECT id FROM users WHERE slug = $1', [slug])
        return id
      },
    }
  }

  /** What the web server sends for a guest. A fresh IP per test keeps rate limits apart. */
  let guestIp = 0
  const asGuest = () => {
    const headers = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: `10.0.0.${guestIp}` }
    return {
      firstSlot: async (slug: string): Promise<string> => {
        const from = new Date(Date.now() + 24 * HOUR).toISOString()
        const to = new Date(Date.now() + 48 * HOUR).toISOString()
        const res = await server()
          .get(`/public/users/${slug}/slots?from=${from}&to=${to}`)
          .set(headers)
          .expect(200)
        return res.body[0].startsAt
      },
      book: (slug: string, startsAt: string) =>
        server()
          .post(`/public/users/${slug}/bookings`)
          .set(headers)
          .send({ startsAt, guestName: 'Peter', guestEmail: 'peter@example.com' }),
      view: (token: string) => server().get(`/public/bookings/${token}`).set(headers),
      cancel: (token: string) => server().post(`/public/bookings/${token}/cancel`).set(headers),
    }
  }

  /** A booking made through the booking page: its id, cancel token and start. */
  const bookFirstSlot = async (slug: string) => {
    const guest = asGuest()
    const startsAt = await guest.firstSlot(slug)
    const res = await guest.book(slug, startsAt).expect(201)
    return { id: res.body.id as string, token: res.body.cancelToken as string, startsAt }
  }

  /** Inserts a booking that started `hoursAgo` hours ago, which the booking page cannot make. */
  const insertStarted = async (userId: string, hoursAgo: number) => {
    const startsAt = new Date(Date.now() - hoursAgo * HOUR)
    const [{ id, cancel_token }] = await dataSource.query(
      `INSERT INTO bookings (user_id, guest_name, guest_email, starts_at, ends_at)
       VALUES ($1, 'Early', 'early@example.com', $2, $3) RETURNING id, cancel_token`,
      [userId, startsAt, new Date(startsAt.getTime() + HOUR)],
    )
    return { id: id as string, token: cancel_token as string }
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    setTestEnv(container.getConnectionUri())
    const { AppModule } = await import('../src/app.module.js')
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    await app.init()
    dataSource = app.get(DataSource)
  }, 120_000)

  afterAll(async () => {
    await app?.close()
    await container?.stop()
  })

  beforeEach(async () => {
    guestIp++
    await dataSource.query('TRUNCATE users CASCADE')
  })

  describe('by the owner', () => {
    it('cancels a booking and frees its slot', async () => {
      await asOwner().onboard('jana')
      const booking = await bookFirstSlot('jana')

      const res = await asOwner().cancel(booking.id).expect(200)
      expect(res.body).toMatchObject({
        id: booking.id,
        startsAt: booking.startsAt,
        status: 'cancelled',
        cancelledBy: 'owner',
      })
      expect((await asOwner().list().expect(200)).body.bookings).toEqual([res.body])

      // The slot is offered and can be booked again.
      expect(await asGuest().firstSlot('jana')).toBe(booking.startsAt)
      await asGuest().book('jana', booking.startsAt).expect(201)
    })

    it('returns a cancelled booking unchanged when cancelled again', async () => {
      await asOwner().onboard('jana')
      const booking = await bookFirstSlot('jana')
      await asGuest().cancel(booking.token).expect(200)

      const res = await asOwner().cancel(booking.id).expect(200)
      expect(res.body).toMatchObject({ status: 'cancelled', cancelledBy: 'guest' })
    })

    it('cannot cancel a booking that has started or ended', async () => {
      const userId = await asOwner().onboard('jana')
      const running = await insertStarted(userId, 0.5)
      const ended = await insertStarted(userId, 5)

      await asOwner().cancel(running.id).expect(409)
      await asOwner().cancel(ended.id).expect(409)
      const [{ count }] = await dataSource.query(
        "SELECT count(*)::int AS count FROM bookings WHERE status = 'confirmed'",
      )
      expect(count).toBe(2)
    })

    it('cannot cancel another owner’s booking, and cannot tell it exists', async () => {
      const other = asOwner(ownerToken({ sub: 'user_other', email: 'other@example.com' }))
      await other.onboard('other')
      const othersBooking = await bookFirstSlot('other')
      await asOwner().onboard('jana')

      await asOwner().cancel(othersBooking.id).expect(404)
      await asOwner().cancel(UNKNOWN_ID).expect(404)
      await asOwner().cancel('not-a-uuid').expect(404)
      expect((await other.list().expect(200)).body.bookings[0].status).toBe('confirmed')
    })

    it('is 404 before onboarding', async () => {
      await asOwner().cancel(UNKNOWN_ID).expect(404)
    })
  })

  describe('by the guest', () => {
    it('shows the booking with its owner', async () => {
      await asOwner().onboard('jana')
      const booking = await bookFirstSlot('jana')

      const res = await asGuest().view(booking.token).expect(200)
      expect(res.body).toEqual({
        startsAt: booking.startsAt,
        endsAt: expect.any(String),
        guestName: 'Peter',
        status: 'confirmed',
        cancelledBy: null,
        owner: {
          name: 'Jana',
          slug: 'jana',
          timezone: 'Europe/Prague',
          slotDurationMinutes: 30,
          locationKind: null,
          bookingHorizonDays: 60,
        },
      })
    })

    it('cancels the booking; the owner sees who cancelled it', async () => {
      await asOwner().onboard('jana')
      const booking = await bookFirstSlot('jana')

      const res = await asGuest().cancel(booking.token).expect(200)
      expect(res.body).toMatchObject({ status: 'cancelled', cancelledBy: 'guest' })
      expect((await asOwner().list().expect(200)).body.bookings[0]).toMatchObject({
        id: booking.id,
        status: 'cancelled',
        cancelledBy: 'guest',
      })
      await asGuest().book('jana', booking.startsAt).expect(201)
    })

    it('sees that the owner cancelled the booking', async () => {
      await asOwner().onboard('jana')
      const booking = await bookFirstSlot('jana')
      await asOwner().cancel(booking.id).expect(200)

      expect((await asGuest().view(booking.token).expect(200)).body.cancelledBy).toBe('owner')
      const again = await asGuest().cancel(booking.token).expect(200)
      expect(again.body).toMatchObject({ status: 'cancelled', cancelledBy: 'owner' })
    })

    it('cannot cancel a booking that has started', async () => {
      const userId = await asOwner().onboard('jana')
      const running = await insertStarted(userId, 0.5)

      await asGuest().cancel(running.token).expect(409)
      expect((await asGuest().view(running.token).expect(200)).body.status).toBe('confirmed')
    })

    it('is 404 for an unknown or malformed token', async () => {
      await asGuest().view(UNKNOWN_ID).expect(404)
      await asGuest().cancel(UNKNOWN_ID).expect(404)
      await asGuest().view('not-a-uuid').expect(404)
    })

    it('needs the internal key', async () => {
      await server().get(`/public/bookings/${UNKNOWN_ID}`).expect(401)
    })
  })

  it('records one cancellation when the owner and the guest cancel at the same time', async () => {
    await asOwner().onboard('jana')
    const booking = await bookFirstSlot('jana')

    const [byOwner, byGuest] = await Promise.all([
      asOwner().cancel(booking.id).expect(200),
      asGuest().cancel(booking.token).expect(200),
    ])
    // Both see the same, single cancellation.
    expect(byOwner.body.cancelledBy).toBe(byGuest.body.cancelledBy)
    const rows = await dataSource.query('SELECT cancelled_by FROM bookings WHERE id = $1', [
      booking.id,
    ])
    expect(rows).toEqual([{ cancelled_by: byOwner.body.cancelledBy }])
  })
})
