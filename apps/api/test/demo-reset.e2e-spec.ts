import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DataSource } from 'typeorm'
import { AvailabilityRule } from '../src/availability/availability-rule.entity.js'
import { Booking } from '../src/bookings/booking.entity.js'
import { buildDataSourceOptions } from '../src/database/database.options.js'
import { resetDemoData } from '../src/demo/demo-data.js'

/** Starting the app with DEMO_RESET_ON_START=true puts the demo calendar back into its seeded state. */
describe('demo reset on startup', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication | undefined
  let dataSource: DataSource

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

  it('removes guest bookings and restores availability and sample bookings', async () => {
    // A demo that visitors have been playing with.
    const demo = await resetDemoData(dataSource)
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

    // ConfigModule reads the environment when AppModule is imported, so import it afterwards.
    process.env.DATABASE_URL = container.getConnectionUri()
    process.env.INTERNAL_API_KEY = 'e2e-internal-key-of-at-least-32-chars'
    process.env.LOG_LEVEL = 'silent'
    process.env.DEMO_RESET_ON_START = 'true'
    const { AppModule } = await import('../src/app.module.js')
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    await app.init() // runs onApplicationBootstrap

    const bookings = await dataSource.getRepository(Booking).findBy({ userId: demo.id })
    expect(bookings.map((b) => b.guestEmail)).not.toContain('visitor@example.com')
    expect(bookings).toHaveLength(6) // 2 sample bookings on each of the next 3 working days
    expect(bookings.every((b) => b.startsAt.getTime() > Date.now())).toBe(true)

    const rules = await dataSource.getRepository(AvailabilityRule).countBy({ userId: demo.id })
    expect(rules).toBe(10) // Mon–Fri, two windows a day
  })
})
