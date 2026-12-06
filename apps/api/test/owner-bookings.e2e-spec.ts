import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { INTERNAL_KEY, ownerToken, setTestEnv } from './support/test-env.js'

const HOUR = 3_600_000
/** A time relative to now, whole minutes, as the API returns it. */
const at = (hoursFromNow: number) =>
  new Date(Math.floor((Date.now() + hoursFromNow * HOUR) / 60_000) * 60_000)

/** The bookings list of the signed-in owner. */
describe('owner bookings API (/me/bookings)', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  const server = () => request(app.getHttpServer())
  const asOwner = (token = ownerToken()) => {
    const auth = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, authorization: `Bearer ${token}` }
    return {
      list: (query = '') => server().get(`/me/bookings${query}`).set(auth),
      onboard: async (slug: string): Promise<string> => {
        await server()
          .put('/me')
          .set(auth)
          .send({ name: 'Jana', slug, timezone: 'Europe/Prague', slotDurationMinutes: 30 })
          .expect(200)
        const [{ id }] = await dataSource.query('SELECT id FROM users WHERE slug = $1', [slug])
        return id
      },
    }
  }

  /** Inserts directly, so that past and cancelled bookings can be set up too. */
  const book = async (
    userId: string,
    guestName: string,
    startsAt: Date,
    status: 'confirmed' | 'cancelled' = 'confirmed',
  ) => {
    const endsAt = new Date(startsAt.getTime() + 30 * 60_000)
    await dataSource.query(
      `INSERT INTO bookings
         (user_id, guest_name, guest_email, starts_at, ends_at, status, cancelled_at, cancelled_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId,
        guestName,
        `${guestName.toLowerCase()}@example.com`,
        startsAt,
        endsAt,
        status,
        status === 'cancelled' ? new Date() : null,
        status === 'cancelled' ? 'guest' : null,
      ],
    )
    return { startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() }
  }

  const names = (body: { bookings: { guestName: string }[] }) =>
    body.bookings.map((booking) => booking.guestName)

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
    await dataSource.query('TRUNCATE users CASCADE')
  })

  it('is 404 before onboarding and empty right after it', async () => {
    await asOwner().list().expect(404)
    await asOwner().onboard('jana')
    expect((await asOwner().list().expect(200)).body).toEqual({ bookings: [] })
    expect((await asOwner().list('?scope=past').expect(200)).body).toEqual({ bookings: [] })
  })

  it('returns a booking with the guest’s details, but without the cancel token', async () => {
    const userId = await asOwner().onboard('jana')
    const times = await book(userId, 'Peter', at(24))

    const [booking] = (await asOwner().list().expect(200)).body.bookings
    expect(booking).toEqual({
      id: expect.any(String),
      guestName: 'Peter',
      guestEmail: 'peter@example.com',
      ...times,
      status: 'confirmed',
      cancelledBy: null,
    })
  })

  it('splits upcoming and past: upcoming soonest first, past latest first', async () => {
    const userId = await asOwner().onboard('jana')
    await book(userId, 'Later', at(48))
    await book(userId, 'Soon', at(2))
    await book(userId, 'Running', at(-0.25)) // started 15 minutes ago, still upcoming
    await book(userId, 'Yesterday', at(-24))
    await book(userId, 'LastWeek', at(-24 * 7))

    expect(names((await asOwner().list().expect(200)).body)).toEqual(['Running', 'Soon', 'Later'])
    expect(names((await asOwner().list('?scope=upcoming').expect(200)).body)).toEqual([
      'Running',
      'Soon',
      'Later',
    ])
    expect(names((await asOwner().list('?scope=past').expect(200)).body)).toEqual([
      'Yesterday',
      'LastWeek',
    ])
  })

  it('includes cancelled bookings with their status', async () => {
    const userId = await asOwner().onboard('jana')
    await book(userId, 'Cancelled', at(5), 'cancelled')
    await book(userId, 'Confirmed', at(5))

    const { bookings } = (await asOwner().list().expect(200)).body
    expect(bookings.map((b: { status: string }) => b.status).sort()).toEqual([
      'cancelled',
      'confirmed',
    ])
  })

  it('returns at most 50 past bookings, the latest ones', async () => {
    const userId = await asOwner().onboard('jana')
    for (let day = 1; day <= 52; day++) await book(userId, `Day${day}`, at(-24 * day))

    const past = names((await asOwner().list('?scope=past').expect(200)).body)
    expect(past).toHaveLength(50)
    expect(past[0]).toBe('Day1')
    expect(past.at(-1)).toBe('Day50')
  })

  it('shows only the signed-in owner’s bookings', async () => {
    const other = asOwner(ownerToken({ sub: 'user_other', email: 'other@example.com' }))
    await book(await other.onboard('other'), 'ForOther', at(3))
    await book(await asOwner().onboard('jana'), 'ForJana', at(3))

    expect(names((await asOwner().list().expect(200)).body)).toEqual(['ForJana'])
    expect(names((await other.list().expect(200)).body)).toEqual(['ForOther'])
  })

  it('rejects an unknown scope', async () => {
    await asOwner().onboard('jana')
    await asOwner().list('?scope=all').expect(400)
  })
})
