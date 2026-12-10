import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DateTime } from 'luxon'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { INTERNAL_KEY, ownerToken, setTestEnv } from './support/test-env.js'

const ZONE = 'Europe/Prague'
const window = (weekday: number, startTime: string, endTime: string) => ({
  weekday,
  startTime,
  endTime,
})

/** The owner's weekly schedule over HTTP, and its effect on the public booking page. */
describe('owner availability API (/me/availability)', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  const server = () => request(app.getHttpServer())
  const asOwner = (token = ownerToken()) => {
    const auth = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, authorization: `Bearer ${token}` }
    return {
      get: () => server().get('/me/availability').set(auth),
      put: (rules: unknown) => server().put('/me/availability').set(auth).send({ rules }),
      onboard: (slug: string) =>
        server()
          .put('/me')
          .set(auth)
          .send({ name: 'Jana', slug, timezone: ZONE, slotDurationMinutes: 30 })
          .expect(200),
    }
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
    await dataSource.query('TRUNCATE users CASCADE')
  })

  it('is 404 before onboarding and empty right after it', async () => {
    await asOwner().get().expect(404)
    await asOwner().put([]).expect(404)
    await asOwner().onboard('jana')
    const res = await asOwner().get().expect(200)
    expect(res.body).toEqual({ rules: [] })
  })

  it('finishes onboarding with the first save, which needs at least one window', async () => {
    await asOwner().onboard('jana')
    const me = () =>
      server()
        .get('/me')
        .set(INTERNAL_KEY_HEADER, INTERNAL_KEY)
        .set('authorization', `Bearer ${ownerToken()}`)
    expect((await me().expect(200)).body.onboarded).toBe(false)

    const empty = await asOwner().put([]).expect(400)
    expect(empty.body.message).toBe('Add at least one time window to finish onboarding')
    expect((await me().expect(200)).body.onboarded).toBe(false)

    await asOwner()
      .put([window(1, '09:00', '12:00')])
      .expect(200)
    expect((await me().expect(200)).body.onboarded).toBe(true)

    // Later an empty week is a vacation, and onboarding stays finished.
    await asOwner().put([]).expect(200)
    expect((await me().expect(200)).body.onboarded).toBe(true)
  })

  it('saves a schedule and returns it sorted, in HH:MM', async () => {
    await asOwner().onboard('jana')
    const rules = [
      window(2, '13:00', '17:00'),
      window(1, '22:00', '24:00'),
      window(2, '09:00', '12:00'),
    ]
    const saved = await asOwner().put(rules).expect(200)

    const sorted = [rules[1], rules[2], rules[0]]
    expect(saved.body).toEqual({ rules: sorted })
    expect((await asOwner().get().expect(200)).body).toEqual({ rules: sorted })
  })

  it('replaces the whole schedule, and only the signed-in owner’s', async () => {
    const other = asOwner(ownerToken({ sub: 'user_other', email: 'other@example.com' }))
    await other.onboard('other')
    await other.put([window(3, '08:00', '10:00')]).expect(200)

    await asOwner().onboard('jana')
    await asOwner()
      .put([window(1, '09:00', '12:00'), window(2, '09:00', '12:00')])
      .expect(200)
    await asOwner()
      .put([window(5, '10:00', '11:00')])
      .expect(200)

    expect((await asOwner().get()).body).toEqual({ rules: [window(5, '10:00', '11:00')] })
    expect((await other.get()).body).toEqual({ rules: [window(3, '08:00', '10:00')] })

    await asOwner().put([]).expect(200)
    expect((await asOwner().get()).body).toEqual({ rules: [] })
  })

  it('rejects invalid windows and overlaps, keeping the saved schedule', async () => {
    await asOwner().onboard('jana')
    await asOwner()
      .put([window(1, '09:00', '12:00')])
      .expect(200)

    for (const rules of [
      [window(8, '09:00', '10:00')],
      [window(1, '09:10', '10:00')],
      [window(1, '9:00', '10:00')],
      [window(1, '24:00', '24:00')],
      [window(1, '23:00', '24:15')],
      [window(1, '12:00', '09:00')],
      [window(1, '09:00', '12:00'), window(1, '11:00', '14:00')],
      [{ weekday: 1, startTime: '09:00', endTime: '10:00', userId: 'someone-else' }],
      'not a list',
    ]) {
      await asOwner().put(rules).expect(400)
    }

    const overlap = await asOwner()
      .put([window(1, '09:00', '12:00'), window(1, '11:00', '14:00')])
      .expect(400)
    expect(overlap.body.message).toBe('Monday: 09:00–12:00 and 11:00–14:00 overlap')
    expect((await asOwner().get()).body).toEqual({ rules: [window(1, '09:00', '12:00')] })
  })

  it('keeps one whole schedule when saves happen at the same time', async () => {
    await asOwner().onboard('jana')
    const schedules = [1, 2, 3, 4, 5].map((weekday) => [
      window(weekday, '09:00', '12:00'),
      window(weekday, '13:00', '17:00'),
    ])
    const results = await Promise.all(schedules.map((rules) => asOwner().put(rules)))
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200])

    const { rules } = (await asOwner().get()).body
    expect(schedules).toContainEqual(rules)
  })

  it('makes the public page offer the new hours', async () => {
    await asOwner().onboard('jana')
    const day = DateTime.now().setZone(ZONE).plus({ days: 3 }).startOf('day')
    const slots = () =>
      server()
        .get('/public/users/jana/slots')
        .set(INTERNAL_KEY_HEADER, INTERNAL_KEY)
        .query({ from: day.toUTC().toISO(), to: day.plus({ days: 1 }).toUTC().toISO() })
        .expect(200)

    expect((await slots()).body).toEqual([])
    await asOwner()
      .put([window(day.weekday, '09:00', '10:00')])
      .expect(200)
    const offered = (await slots()).body as { startsAt: string }[]
    expect(
      offered.map((s) => DateTime.fromISO(s.startsAt).setZone(ZONE).toFormat('HH:mm')),
    ).toEqual(['09:00', '09:30'])
  })
})
