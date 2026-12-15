import { Info } from 'luxon'

export interface ScheduleWindow {
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: number
  startTime: string
  endTime: string
}

/** More windows than this on one day is almost certainly a mistake. */
export const MAX_WINDOWS_PER_DAY = 6

/** Index 0 is ISO weekday 1 (Monday), as in Luxon. */
const DAY_NAMES = Info.weekdays('long', { locale: 'en' })

/** "09:30" → 570; also accepts the seconds Postgres adds ("09:30:00"). */
export const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

/**
 * Finds what per-field validation cannot see. Overlapping windows would offer the same slot
 * twice; windows that only touch (9–12 and 12–17) are fine.
 */
export const findScheduleProblem = (windows: ScheduleWindow[]): string | undefined => {
  for (let weekday = 1; weekday <= 7; weekday++) {
    const day = DAY_NAMES[weekday - 1]
    const ofDay = windows
      .filter((w) => w.weekday === weekday)
      .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime))

    if (ofDay.length > MAX_WINDOWS_PER_DAY) {
      return `${day}: at most ${MAX_WINDOWS_PER_DAY} time ranges`
    }
    for (const [index, window] of ofDay.entries()) {
      if (toMinutes(window.startTime) >= toMinutes(window.endTime)) {
        return `${day} ${window.startTime}–${window.endTime}: the start must be before the end`
      }
      const previous = ofDay[index - 1]
      if (previous && toMinutes(window.startTime) < toMinutes(previous.endTime)) {
        return `${day}: ${previous.startTime}–${previous.endTime} and ${window.startTime}–${window.endTime} overlap`
      }
    }
  }
  return undefined
}
