/**
 * The owner's weekly schedule as the web app shows and edits it. Times are "HH:MM" in the
 * owner's time zone; the API validates everything again.
 */

export type Window = { startTime: string; endTime: string }
export type WeeklyWindow = Window & { weekday: number }

export const WEEKDAYS = [
  { weekday: 1, short: 'Mon', name: 'Monday' },
  { weekday: 2, short: 'Tue', name: 'Tuesday' },
  { weekday: 3, short: 'Wed', name: 'Wednesday' },
  { weekday: 4, short: 'Thu', name: 'Thursday' },
  { weekday: 5, short: 'Fri', name: 'Friday' },
  { weekday: 6, short: 'Sat', name: 'Saturday' },
  { weekday: 7, short: 'Sun', name: 'Sunday' },
] as const

export const MAX_WINDOWS_PER_DAY = 6

/** 00:00, 00:15 … 24:00 */
export const QUARTER_HOURS = Array.from({ length: 97 }, (_, i) => {
  const minutes = i * 15
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
})

/** What a new owner starts from: Monday to Friday, 9 to 5. */
export const SUGGESTED_SCHEDULE: WeeklyWindow[] = [1, 2, 3, 4, 5].map((weekday) => ({
  weekday,
  startTime: '09:00',
  endTime: '17:00',
}))

/** "09:00" → "9:00" */
export const formatWallTime = (time: string): string => {
  return time.replace(/^0(\d)/, '$1')
}

export const formatWindows = (windows: Window[]): string => {
  return windows
    .map((w) => `${formatWallTime(w.startTime)}–${formatWallTime(w.endTime)}`)
    .join(', ')
}

const minutes = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

/** The first problem of one day's windows, as the API would report it; undefined when fine. */
export const dayProblem = (windows: Window[]): string | undefined => {
  const sorted = [...windows].sort((a, b) => minutes(a.startTime) - minutes(b.startTime))
  for (const [index, window] of sorted.entries()) {
    if (minutes(window.startTime) >= minutes(window.endTime)) {
      return `${formatWindows([window])}: the start must be before the end`
    }
    const previous = sorted[index - 1]
    if (previous && minutes(window.startTime) < minutes(previous.endTime)) {
      return `${formatWindows([previous])} and ${formatWindows([window])} overlap`
    }
  }
  return undefined
}

/**
 * One line per run of days with the same hours, e.g. "Mon–Fri 9:00–17:00".
 * Days without hours are left out.
 */
export const summarizeSchedule = (rules: WeeklyWindow[]): string[] => {
  const hoursOf = (weekday: number) =>
    formatWindows(rules.filter((rule) => rule.weekday === weekday))

  const lines: string[] = []
  let runStart = 0
  for (let i = 1; i <= WEEKDAYS.length; i++) {
    const hours = hoursOf(WEEKDAYS[runStart].weekday)
    if (i < WEEKDAYS.length && hoursOf(WEEKDAYS[i].weekday) === hours) continue
    if (hours) {
      const first = WEEKDAYS[runStart].short
      const last = WEEKDAYS[i - 1].short
      lines.push(`${first === last ? first : `${first}–${last}`} ${hours}`)
    }
    runStart = i
  }
  return lines
}
