// Formatting in the browser's time zone (these run in Client Components only).

/** Local calendar date of an instant, as YYYY-MM-DD. */
export function dayKey(iso: string): string {
  const date = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** "Mon 8" for a YYYY-MM-DD key. */
export function formatDay(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
  })
}

/** "10:30" in the browser's time zone. */
export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
}

/** "Monday 8 December, 10:00–10:30". */
export function formatRange(startsAt: string, endsAt: string): string {
  const date = new Date(startsAt).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })
  return `${date}, ${formatTime(startsAt)}–${formatTime(endsAt)}`
}
