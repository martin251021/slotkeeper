// Formatting in the browser's time zone (these run in Client Components only).

/** Local calendar date of an instant, as YYYY-MM-DD. */
export const dayKey = (iso: string): string => {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "Mon 8", or "Fri 1 Jan" with `withMonth`, for a YYYY-MM-DD key. */
export const formatDay = (key: string, withMonth = false): string => {
  return keyToDate(key).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: withMonth ? 'short' : undefined,
  })
}

/** "December 2026", or "December 2026 – January 2027" when the keys span two months. */
export const formatMonths = (firstKey: string, lastKey: string): string => {
  const month = (key: string) =>
    keyToDate(key).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const first = month(firstKey)
  const last = month(lastKey)
  return first === last ? first : `${first} – ${last}`
}

/** "YYYY-MM" part of a day key. */
export const monthOf = (key: string): string => {
  return key.slice(0, 7)
}

const keyToDate = (key: string): Date => {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

/** "10:30" in the browser's time zone. */
export const formatTime = (iso: string): string => {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** "Monday 8 December, 10:00–10:30". */
export const formatRange = (startsAt: string, endsAt: string): string => {
  const date = new Date(startsAt).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return `${date}, ${formatTime(startsAt)}–${formatTime(endsAt)}`
}
