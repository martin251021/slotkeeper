// Dates in the browser's time zone (these run in Client Components only). date-fns works on
// local `Date`s, so every key and label here is in the guest's own zone.
import { addDays, format, parse } from 'date-fns'
import type { Slot } from '../api/types'
import { formatDate } from './format'

/** Local calendar date of an instant or `Date`, as YYYY-MM-DD. */
export const dayKey = (instant: string | Date): string => {
  return format(instant, 'yyyy-MM-dd')
}

/** Local month of an instant or `Date`, as YYYY-MM. */
export const monthKey = (instant: string | Date): string => {
  return format(instant, 'yyyy-MM')
}

/** Local month `days` days from now, as YYYY-MM: the last month within the booking horizon. */
export const monthInDays = (days: number): string => {
  return monthKey(addDays(new Date(), days))
}

/** Local midnight of a YYYY-MM-DD key. */
export const dayKeyToDate = (key: string): Date => {
  return parse(key, 'yyyy-MM-dd', new Date())
}

/** Local midnight of the first day of a YYYY-MM key. */
export const monthKeyToDate = (key: string): Date => {
  return parse(key, 'yyyy-MM', new Date())
}

/** Slots by local day, in order, keeping only the days of the given local month. */
export const groupSlotsByDay = (slots: Slot[], month: string): Map<string, Slot[]> => {
  const byDay = new Map<string, Slot[]>()
  for (const slot of slots) {
    const key = dayKey(slot.startsAt)
    if (!key.startsWith(month)) continue
    const list = byDay.get(key)
    if (list) list.push(slot)
    else byDay.set(key, [slot])
  }
  return byDay
}

/** "December 2026" for a YYYY-MM key. */
export const formatMonth = (key: string): string => {
  return format(monthKeyToDate(key), 'MMMM yyyy')
}

/** "Monday, December 14" for a YYYY-MM-DD key. */
export const formatDay = (key: string): string => {
  return formatDate(dayKeyToDate(key))
}

/** "10:30" in the browser's time zone. */
export const formatTime = (iso: string): string => {
  return format(iso, 'HH:mm')
}

/** "Monday, December 8, 10:00–10:30". */
export const formatRange = (startsAt: string, endsAt: string): string => {
  return `${formatDate(startsAt)}, ${formatTime(startsAt)}–${formatTime(endsAt)}`
}
