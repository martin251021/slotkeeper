import { DateTime } from 'luxon';
import type { DataSource } from 'typeorm';
import { AvailabilityRule } from '../availability/availability-rule.entity.js';
import { Booking } from '../bookings/booking.entity.js';
import { User } from '../users/user.entity.js';

export const DEMO_USER = {
  slug: 'demo',
  email: 'demo@slotkeeper.dev',
  name: 'Demo Owner',
  timezone: 'Europe/Bratislava',
  slotDurationMinutes: 30,
} as const;

/** Mon–Fri 9:00–12:00 and 13:00–17:00 (lunch break in between). */
const WEEKDAY_WINDOWS = [
  ['09:00', '12:00'],
  ['13:00', '17:00'],
] as const;

/** Local times of sample bookings placed on the next few working days. */
const SAMPLE_BOOKINGS = [
  { time: '10:00', guestName: 'Jana Nováková', guestEmail: 'jana@example.com' },
  { time: '14:30', guestName: 'Peter Horváth', guestEmail: 'peter@example.com' },
] as const;
const SAMPLE_DAYS = 3;

/**
 * Puts the demo calendar into a known state: upserts the demo user and replaces
 * its availability and bookings. Idempotent — safe to run repeatedly
 * (seed script now, a daily reset job later).
 */
export async function resetDemoData(dataSource: DataSource, now = DateTime.utc()): Promise<User> {
  return dataSource.transaction(async (em) => {
    const users = em.getRepository(User);

    let user = await users.findOneBy({ slug: DEMO_USER.slug });
    user = users.merge(user ?? users.create(), DEMO_USER);
    user = await users.save(user);

    await em.delete(Booking, { userId: user.id });
    await em.delete(AvailabilityRule, { userId: user.id });

    const rules: Partial<AvailabilityRule>[] = [];
    for (let weekday = 1; weekday <= 5; weekday++) {
      for (const [startTime, endTime] of WEEKDAY_WINDOWS) {
        rules.push({ userId: user.id, weekday, startTime, endTime });
      }
    }
    await em.insert(AvailabilityRule, rules);

    const bookings: Partial<Booking>[] = [];
    let day = now.setZone(user.timezone).startOf('day');
    while (bookings.length < SAMPLE_DAYS * SAMPLE_BOOKINGS.length) {
      day = day.plus({ days: 1 });
      if (day.weekday > 5) continue;

      for (const sample of SAMPLE_BOOKINGS) {
        const [hour, minute] = sample.time.split(':').map(Number);
        const start = day.set({ hour, minute });
        bookings.push({
          userId: user.id,
          guestName: sample.guestName,
          guestEmail: sample.guestEmail,
          startsAt: start.toJSDate(),
          endsAt: start.plus({ minutes: user.slotDurationMinutes }).toJSDate(),
        });
      }
    }
    await em.insert(Booking, bookings);

    return user;
  });
}
