// Client Components only: date-fns works on local `Date`s, so every key is in the guest's zone.
import { addDays, format, parse } from 'date-fns'
import type { Slot } from '../api/types'
import { formatDate } from './format'

export const dayKey = (instant: string | Date): string => {
  return format(instant, 'yyyy-MM-dd')
}

export const monthKey = (instant: string | Date): string => {
  return format(instant, 'yyyy-MM')
}

/** The last month within a booking horizon of `days`. */
export const monthInDays = (days: number): string => {
  return monthKey(addDays(new Date(), days))
}

export const dayKeyToDate = (key: string): Date => {
  return parse(key, 'yyyy-MM-dd', new Date())
}

export const monthKeyToDate = (key: string): Date => {
  return parse(key, 'yyyy-MM', new Date())
}

/** Keeps only the days of the given local month. */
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

export const formatMonth = (key: string): string => {
  return format(monthKeyToDate(key), 'MMMM yyyy')
}

export const formatDay = (key: string): string => {
  return formatDate(dayKeyToDate(key))
}

export const formatTime = (iso: string): string => {
  return format(iso, 'HH:mm')
}

export const formatRange = (startsAt: string, endsAt: string): string => {
  return `${formatDate(startsAt)}, ${formatTime(startsAt)}–${formatTime(endsAt)}`
}
