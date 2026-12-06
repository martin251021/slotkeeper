import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { Booking } from '../src/bookings/booking.entity.js'
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { resetDemoData } from '../src/demo/demo-data.js'
import { INTERNAL_KEY, setTestEnv } from './support/test-env.js'

const HOUR = 3_600_000

/** The read-only demo dashboard: the demo owner's data; visitors' bookings anonymized. */
describe('demo dashboard', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  const server = () => request(app.getHttpServer())
  const headers = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: '10.0.0.1' }
  const get = (path: string) => server().get(path).set(headers)
  type ListedBooking = {
    guestName: string | null
    guestEmail: string | null
    startsAt: string
    cancelledBy: string | null
  }
  const bookings = async (scope: string): Promise<ListedBooking[]> =>
    (await get(`/demo/bookings?scope=${scope}`).expect(200)).body.bookings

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

  it('shows the demo owner, the sample bookings and the hours', async () => {
    await resetDemoData(dataSource)

    const profile = await get('/demo/profile').expect(200)
    expect(profile.body).toMatchObject({ slug: 'demo', name: 'Demo Owner' })
    const availability = await get('/demo/availability').expect(200)
    expect(availability.body.rules).toHaveLength(10) // Mon–Fri, two windows a day

    const upcoming = await bookings('upcoming')
    expect(upcoming).toHaveLength(6)
    expect(
      upcoming
        .map((b) => b.cancelledBy)
        .filter(Boolean)
        .sort(),
    ).toEqual(['guest', 'owner'])
    expect(upcoming.map((b) => b.startsAt)).toEqual(upcoming.map((b) => b.startsAt).sort())

    const past = await bookings('past')
    expect(past).toHaveLength(4)
    expect(past.every((b) => new Date(b.startsAt).getTime() < Date.now())).toBe(true)
    expect(past.map((b) => b.startsAt)).toEqual(
      past
        .map((b) => b.startsAt)
        .sort()
        .reverse(),
    )
  })

  /** Books the first free demo slot as a visitor would; returns the booking's start and cancel token. */
  const bookAsVisitor = async (guestName: string, guestEmail: string) => {
    const from = new Date(Date.now() + HOUR).toISOString()
    const to = new Date(Date.now() + 14 * 24 * HOUR).toISOString()
    const slots = await get(`/public/users/demo/slots?from=${from}&to=${to}`).expect(200)
    const startsAt: string = slots.body[0].startsAt
    const res = await server()
      .post('/public/users/demo/bookings')
      .set(headers)
      .send({ startsAt, guestName, guestEmail })
      .expect(201)
    return { startsAt, token: res.body.cancelToken as string }
  }

  it("shows visitors' bookings with the time and status only", async () => {
    await resetDemoData(dataSource)
    const { startsAt } = await bookAsVisitor('Real Visitor', 'real.visitor@gmail.com')

    const upcoming = await bookings('upcoming')
    expect(upcoming).toHaveLength(7)
    const visitor = upcoming.find((b) => b.startsAt === startsAt)
    expect(visitor).toMatchObject({
      guestName: null,
      guestEmail: null,
      status: 'confirmed',
      cancelledBy: null,
    })
    expect(JSON.stringify(upcoming)).not.toContain('Real Visitor')
    expect(JSON.stringify(upcoming)).not.toContain('real.visitor@gmail.com')
    // The samples stay in full.
    expect(upcoming.filter((b) => b.guestName !== null)).toHaveLength(6)
    expect(upcoming.find((b) => b.guestName === 'Emma Johnson')?.guestEmail).toBe(
      'emma@example.com',
    )
  })

  it("shows a visitor's cancellation, still anonymized", async () => {
    await resetDemoData(dataSource)
    const { startsAt, token } = await bookAsVisitor('Real Visitor', 'real.visitor@gmail.com')
    await server().post(`/public/bookings/${token}/cancel`).set(headers).expect(200)

    const visitor = (await bookings('upcoming')).find((b) => b.startsAt === startsAt)
    expect(visitor).toMatchObject({
      guestName: null,
      guestEmail: null,
      status: 'cancelled',
      cancelledBy: 'guest',
    })
  })

  it("anonymizes visitors' past bookings too", async () => {
    const demo = await resetDemoData(dataSource)
    // A visitor's booking that has already ended; the booking page only books the future.
    const startsAt = new Date(Date.now() - 2 * HOUR)
    await dataSource.getRepository(Booking).insert({
      userId: demo.id,
      guestName: 'Past Visitor',
      guestEmail: 'past.visitor@gmail.com',
      startsAt,
      endsAt: new Date(startsAt.getTime() + HOUR / 2),
    })

    const past = await bookings('past')
    expect(past).toHaveLength(5)
    expect(past.find((b) => b.startsAt === startsAt.toISOString())).toMatchObject({
      guestName: null,
      guestEmail: null,
      status: 'confirmed',
    })
    expect(JSON.stringify(past)).not.toMatch(/Past Visitor|past\.visitor/)
  })

  it('cannot be marked as a sample by the guest', async () => {
    await resetDemoData(dataSource)
    const from = new Date(Date.now() + HOUR).toISOString()
    const to = new Date(Date.now() + 14 * 24 * HOUR).toISOString()
    const slots = await server()
      .get(`/public/users/demo/slots?from=${from}&to=${to}`)
      .set(headers)
      .expect(200)
    await server()
      .post('/public/users/demo/bookings')
      .set(headers)
      .send({
        startsAt: slots.body[0].startsAt,
        guestName: 'Visitor',
        guestEmail: 'visitor@example.com',
        isSample: true,
      })
      .expect(400)
  })

  it('is 404 before the demo is seeded', async () => {
    await get('/demo/profile').expect(404)
    await get('/demo/bookings').expect(404)
    await get('/demo/availability').expect(404)
  })

  it('needs the internal key', async () => {
    await server().get('/demo/profile').expect(401)
  })
})
