import { DateTime } from 'luxon'
import type { DataSource } from 'typeorm'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking, type CancelledBy } from '../bookings/booking.entity.js'
import { User } from '../users/user.entity.js'

export const DEMO_USER = {
  slug: 'demo',
  email: 'demo@slotkeeper.dev',
  name: 'Demo Owner',
  timezone: 'Europe/Bratislava',
  slotDurationMinutes: 30,
  locationKind: 'video',
  locationDetails: 'https://meet.example.com/slotkeeper-demo',
} as const

/** Mon–Fri 9:00–12:00 and 13:00–17:00 (lunch break in between). */
const WEEKDAY_WINDOWS = [
  ['09:00', '12:00'],
  ['13:00', '17:00'],
] as const

/**
 * Sample bookings on working days around today: `day` 1 is the next working day, -1 the
 * last one before today. Some are cancelled, so that the demo dashboard shows both kinds
 * of cancellation. All emails are example.com.
 */
const SAMPLE_BOOKINGS: readonly {
  day: number
  time: string
  guestName: string
  guestEmail: string
  cancelledBy?: CancelledBy
}[] = [
  { day: 1, time: '10:00', guestName: 'Emma Johnson', guestEmail: 'emma@example.com' },
  { day: 1, time: '14:30', guestName: 'Liam Carter', guestEmail: 'liam@example.com' },
  {
    day: 2,
    time: '09:30',
    guestName: 'Sophie Martin',
    guestEmail: 'sophie@example.com',
    cancelledBy: 'guest',
  },
  { day: 2, time: '11:00', guestName: 'Noah Fischer', guestEmail: 'noah@example.com' },
  {
    day: 3,
    time: '13:00',
    guestName: 'Olivia Rossi',
    guestEmail: 'olivia@example.com',
    cancelledBy: 'owner',
  },
  { day: 3, time: '15:30', guestName: 'Lucas Silva', guestEmail: 'lucas@example.com' },
  { day: -1, time: '10:30', guestName: 'Mia Novak', guestEmail: 'mia@example.com' },
  { day: -1, time: '15:00', guestName: 'Ethan Brooks', guestEmail: 'ethan@example.com' },
  {
    day: -2,
    time: '11:30',
    guestName: 'Chloe Dubois',
    guestEmail: 'chloe@example.com',
    cancelledBy: 'guest',
  },
  { day: -3, time: '09:00', guestName: 'Daniel Weber', guestEmail: 'daniel@example.com' },
]

/**
 * Puts the demo calendar into a known state: upserts the demo user and replaces
 * its availability and bookings. Idempotent — safe to run repeatedly
 * (seed script now, a daily reset job later).
 */
export const resetDemoData = async (
  dataSource: DataSource,
  now = DateTime.utc(),
): Promise<User> => {
  return dataSource.transaction(async (em) => {
    const users = em.getRepository(User)

    let user = await users.findOneBy({ slug: DEMO_USER.slug })
    user = users.merge(user ?? users.create(), {
      ...DEMO_USER,
      onboardedAt: user?.onboardedAt ?? now.toJSDate(),
    })
    user = await users.save(user)

    await em.delete(Booking, { userId: user.id })
    await em.delete(AvailabilityRule, { userId: user.id })

    const rules: Partial<AvailabilityRule>[] = []
    for (let weekday = 1; weekday <= 5; weekday++) {
      for (const [startTime, endTime] of WEEKDAY_WINDOWS) {
        rules.push({ userId: user.id, weekday, startTime, endTime })
      }
    }
    await em.insert(AvailabilityRule, rules)

    const today = now.setZone(user.timezone).startOf('day')
    const bookings: Partial<Booking>[] = SAMPLE_BOOKINGS.map((sample) => {
      const [hour, minute] = sample.time.split(':').map(Number)
      const start = workingDay(today, sample.day).set({ hour, minute })
      return {
        userId: user.id,
        guestName: sample.guestName,
        guestEmail: sample.guestEmail,
        startsAt: start.toJSDate(),
        endsAt: start.plus({ minutes: user.slotDurationMinutes }).toJSDate(),
        isSample: true,
        ...(sample.cancelledBy && {
          status: 'cancelled' as const,
          // A day before the start, but never in the future.
          cancelledAt: DateTime.min(now, start.minus({ days: 1 })).toJSDate(),
          cancelledBy: sample.cancelledBy,
        }),
      }
    })
    await em.insert(Booking, bookings)

    return user
  })
}

/** The `n`-th working day after `day` (before it for a negative `n`). */
const workingDay = (day: DateTime, n: number): DateTime => {
  const step = Math.sign(n)
  let result = day
  for (let left = Math.abs(n); left > 0; ) {
    result = result.plus({ days: step })
    if (result.weekday <= 5) left--
  }
  return result
}
