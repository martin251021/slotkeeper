/**
 * The owner's bookings grouped by day, in the owner's time zone. Pure functions, so they
 * render the same on the server as anywhere else and can be unit-tested.
 */

import { formatDate } from './time/format'

export type BookingTimes = { startsAt: string; endsAt: string }
export type BookingDay<T> = { key: string; label: string; bookings: T[] }

/** Calendar date of an instant in a time zone, as YYYY-MM-DD. */
export const zonedDayKey = (instant: string | Date, timeZone: string): string => {
  // en-CA formats dates as YYYY-MM-DD.
  return new Date(instant).toLocaleDateString('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

/** Whole days from one YYYY-MM-DD key to another; DST does not matter for plain dates. */
const daysBetween = (from: string, to: string): number => {
  const utc = (key: string) => {
    const [year, month, day] = key.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((utc(to) - utc(from)) / 86_400_000)
}

/** "Today", "Tomorrow", "Yesterday", or "Monday, December 8" (with the year when not this one). */
export const dayLabel = (instant: string, timeZone: string, now: Date): string => {
  const today = zonedDayKey(now, timeZone)
  const relative = { [-1]: 'Yesterday', 0: 'Today', 1: 'Tomorrow' }[
    daysBetween(today, zonedDayKey(instant, timeZone))
  ]
  if (relative) return relative
  const sameYear = zonedDayKey(instant, timeZone).slice(0, 4) === today.slice(0, 4)
  return formatDate(instant, { timeZone, withYear: !sameYear })
}

/** Consecutive bookings on the same day, in the order given. */
export const groupBookingsByDay = <T extends BookingTimes>(
  bookings: T[],
  timeZone: string,
  now: Date,
): BookingDay<T>[] => {
  const days: BookingDay<T>[] = []
  for (const booking of bookings) {
    const key = zonedDayKey(booking.startsAt, timeZone)
    const last = days.at(-1)
    if (last?.key === key) last.bookings.push(booking)
    else days.push({ key, label: dayLabel(booking.startsAt, timeZone, now), bookings: [booking] })
  }
  return days
}

/** "10:00–10:30" in the time zone. */
export const formatTimeRange = ({ startsAt, endsAt }: BookingTimes, timeZone: string): string => {
  const time = (iso: string) =>
    new Date(iso).toLocaleTimeString('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' })
  return `${time(startsAt)}–${time(endsAt)}`
}

/**
 * An email address as the address part of a mailto: link. Encoded, because a valid
 * address may contain `?`, `&`, `%` or `#`, which would otherwise end the address.
 */
export const mailtoAddress = (email: string): string => {
  return encodeURIComponent(email).replaceAll('%40', '@')
}

/**
 * A mailto: link with a ready-made message telling the guest that the owner cancelled
 * their booking, for the owner to add their own words to the automatic email.
 */
export const cancellationMailto = (
  booking: BookingTimes & { guestName: string; guestEmail: string },
  owner: { name: string; timeZone: string; bookingPageUrl: string },
): string => {
  const date = formatDate(booking.startsAt, { timeZone: owner.timeZone })
  const when = `${date}, ${formatTimeRange(booking, owner.timeZone)}`
  const zone = owner.timeZone.replaceAll('_', ' ')
  const subject = `Your booking on ${date} is cancelled`
  const body = [
    `Hi ${booking.guestName},`,
    '',
    `I am sorry, but I had to cancel our booking on ${when} (${zone} time).`,
    `If you like, you can book another time here: ${owner.bookingPageUrl}`,
    '',
    owner.name,
  ].join('\n')
  const query = new URLSearchParams({ subject, body }).toString().replaceAll('+', '%20')
  return `mailto:${mailtoAddress(booking.guestEmail)}?${query}`
}
