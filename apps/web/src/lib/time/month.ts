// Months as "YYYY-MM" keys, in plain UTC math, for the server (which does not know the guest's
// time zone). Keys sort like the months they name, so they compare with `<` and `>`.

const MONTH = /^(\d{4})-(0[1-9]|1[0-2])$/

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

/** The month of an instant in UTC, e.g. "2026-12". */
export const utcMonthOf = (ms: number): string => {
  return new Date(ms).toISOString().slice(0, 7)
}

/** A `?month=` search param as a month key, or null when it is missing or not a valid month. */
export const parseMonth = (value: string | string[] | undefined): string | null => {
  return typeof value === 'string' && MONTH.test(value) ? value : null
}

/**
 * The UTC instants a month's slots are fetched for, padded by a day on each side: the guest's
 * own month starts up to 14 hours before or 12 hours after the UTC one, so the padded range
 * holds it in every time zone. The browser trims the list to the guest's month.
 */
export const paddedMonthRange = (month: string): { start: number; end: number } => {
  const [year, monthNumber] = month.split('-').map(Number)
  return {
    start: Date.UTC(year, monthNumber - 1, 1) - DAY_MS,
    end: Date.UTC(year, monthNumber, 1) + DAY_MS,
  }
}

/**
 * The month to fetch for a `?month=` request: the current UTC month by default, and a requested
 * month only between the earliest and the latest month any guest can be in. A guest up to 12
 * hours behind UTC can still be in the previous month; the last month is the one the booking
 * horizon ends in, a day later for guests ahead of UTC.
 */
export const pickMonth = (requested: string | null, now: number, horizonDays: number): string => {
  if (!requested) return utcMonthOf(now)
  const earliest = utcMonthOf(now - 12 * HOUR_MS)
  const latest = utcMonthOf(now + (horizonDays + 1) * DAY_MS)
  if (requested < earliest) return utcMonthOf(now)
  return requested > latest ? latest : requested
}
