import 'reflect-metadata'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import { DataSource, type Repository } from 'typeorm'
import { Booking } from '../src/bookings/booking.entity.js'
import { PG_ERROR, pgErrorCode } from '../src/common/filters/database-exception.filter.js'
import { buildDataSourceOptions } from '../src/database/database.options.js'
import { User } from '../src/users/user.entity.js'

/** Runs against a real Postgres (Testcontainers): the behaviour under test is the database constraint itself. */
/** SQLSTATE of a CHECK constraint violation. */
const CHECK = '23514'

describe('bookings_no_overlap (database constraint)', () => {
  let container: StartedPostgreSqlContainer
  let dataSource: DataSource
  let bookings: Repository<Booking>
  let owner: User

  const at = (time: string) => new Date(`2030-01-07T${time}:00Z`)
  const booking = (start: string, end: string, extra: Partial<Booking> = {}) =>
    bookings.create({
      userId: owner.id,
      guestName: 'Guest',
      guestEmail: 'guest@example.com',
      startsAt: at(start),
      endsAt: at(end),
      ...extra,
    })

  const cancelled: Partial<Booking> = {
    status: 'cancelled',
    cancelledAt: new Date(),
    cancelledBy: 'guest',
  }

  const expectPgError = async (promise: Promise<unknown>, code: string) => {
    const error = await promise.then(
      () => undefined,
      (e: unknown) => e,
    )
    expect(pgErrorCode(error)).toBe(code)
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    dataSource = await new DataSource(
      buildDataSourceOptions({ databaseUrl: container.getConnectionUri(), ssl: false }),
    ).initialize()
    await dataSource.runMigrations()
    bookings = dataSource.getRepository(Booking)
  }, 120_000)

  afterAll(async () => {
    await dataSource?.destroy()
    await container?.stop()
  })

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users CASCADE')
    owner = await dataSource.getRepository(User).save({
      email: 'owner@example.com',
      name: 'Owner',
      slug: 'owner',
    })
  })

  it('rejects an overlapping confirmed booking with 23P01', async () => {
    await bookings.save(booking('09:00', '09:30'))

    await expectPgError(bookings.save(booking('09:15', '09:45')), PG_ERROR.EXCLUSION_VIOLATION)
  })

  it('allows back-to-back bookings (half-open ranges)', async () => {
    await bookings.save(booking('09:00', '09:30'))

    await expect(bookings.save(booking('09:30', '10:00'))).resolves.toBeDefined()
  })

  it('frees the slot once a booking is cancelled', async () => {
    await bookings.save(booking('09:00', '09:30', cancelled))

    await expect(bookings.save(booking('09:00', '09:30'))).resolves.toBeDefined()
  })

  it('keeps the cancellation details in step with the status', async () => {
    // Cancelled without saying when and by whom.
    await expectPgError(bookings.save(booking('09:00', '09:30', { status: 'cancelled' })), CHECK)
    // Confirmed, but with cancellation details.
    await expectPgError(
      bookings.save(booking('10:00', '10:30', { ...cancelled, status: 'confirmed' })),
      CHECK,
    )
    // Cancelled by someone unknown.
    await expectPgError(
      bookings.save(booking('11:00', '11:30', { ...cancelled, cancelledBy: 'admin' as 'owner' })),
      CHECK,
    )
  })

  it("does not block other users' calendars", async () => {
    const other = await dataSource
      .getRepository(User)
      .save({ email: 'other@example.com', name: 'Other', slug: 'other' })
    await bookings.save(booking('09:00', '09:30'))

    await expect(
      bookings.save(booking('09:00', '09:30', { userId: other.id })),
    ).resolves.toBeDefined()
  })

  it('lets exactly one of many concurrent requests for the same slot win', async () => {
    const attempts = 10
    const results = await Promise.allSettled(
      Array.from({ length: attempts }, () => bookings.insert(booking('11:00', '11:30'))),
    )

    const fulfilled = results.filter((r) => r.status === 'fulfilled')
    const rejected = results.filter((r): r is PromiseRejectedResult => r.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(attempts - 1)
    for (const r of rejected) {
      expect(pgErrorCode(r.reason)).toBe(PG_ERROR.EXCLUSION_VIOLATION)
    }
    expect(await bookings.countBy({ userId: owner.id })).toBe(1)
  })
})
