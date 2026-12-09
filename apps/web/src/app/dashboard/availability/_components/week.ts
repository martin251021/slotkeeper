/** The week as the editor holds it, and the pure steps it takes on it. No React here. */
import { QUARTER_HOURS, WEEKDAYS, type WeeklyWindow, type Window } from '@/lib/schedule'

/** Windows per weekday, index 0 = Monday. */
export type Week = Window[][]

export const START_TIMES = QUARTER_HOURS.slice(0, -1) // up to 23:45
export const END_TIMES = QUARTER_HOURS.slice(1) // from 00:15 up to 24:00

export const toWeek = (rules: WeeklyWindow[]): Week =>
  WEEKDAYS.map(({ weekday }) =>
    rules
      .filter((rule) => rule.weekday === weekday)
      .map(({ startTime, endTime }) => ({ startTime, endTime })),
  )

export const toRules = (week: Week): WeeklyWindow[] =>
  week.flatMap((windows, index) => windows.map((w) => ({ weekday: index + 1, ...w })))

/** Same hours on every day, regardless of the order of a day's windows (the API sorts them). */
export const sameWeek = (a: Week, b: Week): boolean => {
  const key = (week: Week) =>
    JSON.stringify(week.map((windows) => windows.map((w) => `${w.startTime}-${w.endTime}`).sort()))
  return key(a) === key(b)
}

/** A sensible next window: 9–17 on an empty day, otherwise an hour right after the last one. */
export const nextWindow = (windows: Window[]): Window => {
  const last = windows.at(-1)
  if (!last) return { startTime: '09:00', endTime: '17:00' }
  const start = Math.min(QUARTER_HOURS.indexOf(last.endTime), START_TIMES.length - 1)
  return {
    startTime: START_TIMES[start],
    endTime: END_TIMES[Math.min(start + 3, END_TIMES.length - 1)],
  }
}

/** Monday's hours on Tuesday to Friday; the weekend stays as it is. */
export const copyMondayToWeekdays = (week: Week): Week =>
  week.map((windows, day) => (day < 5 ? week[0] : windows))
