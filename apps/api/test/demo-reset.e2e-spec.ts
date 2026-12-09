import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { SchedulerRegistry } from '@nestjs/schedule'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DataSource } from 'typeorm'
import { AvailabilityRule } from '../src/availability/availability-rule.entity.js'
import { Booking } from '../src/bookings/booking.entity.js'
import { buildDataSourceOptions } from '../src/database/database.options.js'
import { resetDemoData } from '../src/demo/demo-data.js'
import { DemoResetService } from '../src/demo/demo-reset.service.js'
import { setTestEnv } from './support/test-env.js'

/** With DEMO_RESET=true the demo calendar goes back into its seeded state on startup and nightly. */
describe('demo reset', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication | undefined
  let dataSource: DataSource
  let demoId: string

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    dataSource = await new DataSource(
      buildDataSourceOptions({ databaseUrl: container.getConnectionUri(), ssl: false }),
    ).initialize()
    await dataSource.runMigrations()
  }, 120_000)

  afterAll(async () => {
    await app?.close()
    await dataSource?.destroy()
    await container?.stop()
  })

  /** A demo that visitors have been playing with. */
  const playWithDemo = async (): Promise<void> => {
    const demo = await resetDemoData(dataSource)
    demoId = demo.id
    const guestStart = new Date(Date.now() + 10 * 86_400_000)
    guestStart.setUTCHours(7, 0, 0, 0)
    await dataSource.getRepository(Booking).insert({
      userId: demo.id,
      guestName: 'Visitor',
      guestEmail: 'visitor@example.com',
      startsAt: guestStart,
      endsAt: new Date(guestStart.getTime() + 30 * 60_000),
    })
    await dataSource.getRepository(AvailabilityRule).delete({ userId: demo.id, weekday: 1 })
  }

  const expectSeededDemo = async (): Promise<void> => {
    const bookings = await dataSource.getRepository(Booking).findBy({ userId: demoId })
    expect(bookings.map((b) => b.guestEmail)).not.toContain('visitor@example.com')
    // 6 on the next 3 working days, 4 on the last 3; all of them samples.
    const upcoming = bookings.filter((b) => b.startsAt.getTime() > Date.now())
    expect(upcoming).toHaveLength(6)
    expect(bookings).toHaveLength(10)
    expect(bookings.every((b) => b.isSample)).toBe(true)
    expect(bookings.filter((b) => b.status === 'cancelled')).toHaveLength(3)

    const rules = await dataSource.getRepository(AvailabilityRule).countBy({ userId: demoId })
    expect(rules).toBe(10) // Mon–Fri, two windows a day
  }

  it('removes guest bookings and restores availability and sample bookings on startup', async () => {
    await playWithDemo()

    setTestEnv(container.getConnectionUri(), { DEMO_RESET: 'true' })
    const { AppModule } = await import('../src/app.module.js')
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    await app.init() // runs onApplicationBootstrap

    await expectSeededDemo()
  })

  it('schedules a nightly reset that does the same', async () => {
    if (!app) throw new Error('the app starts in the previous test')
    const job = app.get(SchedulerRegistry).getCronJob('demo-reset')
    expect(job.cronTime.source).toBe('0 3 * * *')

    await playWithDemo()
    await app.get(DemoResetService).resetDaily()

    await expectSeededDemo()
  })
})
