import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { CLIENT_IP_HEADER, INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { resetDemoData } from '../src/demo/demo-data.js'
import { INTERNAL_KEY, setTestEnv } from './support/test-env.js'

const HOUR = 3_600_000

/** The read-only demo dashboard: the demo owner's data, with sample bookings only. */
describe('demo dashboard', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  const server = () => request(app.getHttpServer())
  const headers = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, [CLIENT_IP_HEADER]: '10.0.0.1' }
  const get = (path: string) => server().get(path).set(headers)
  type Booking = { guestName: string; startsAt: string; cancelledBy: string | null }
  const bookings = async (scope: string): Promise<Booking[]> =>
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

  it('never shows the bookings visitors make on the demo page', async () => {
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
        guestName: 'Real Visitor',
        guestEmail: 'real.visitor@gmail.com',
      })
      .expect(201)

    const upcoming = await bookings('upcoming')
    expect(upcoming).toHaveLength(6)
    expect(upcoming.map((b) => b.guestName)).not.toContain('Real Visitor')
    expect(JSON.stringify(upcoming)).not.toContain('real.visitor@gmail.com')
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
