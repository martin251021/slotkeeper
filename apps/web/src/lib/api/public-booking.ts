import 'server-only'
import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import { paddedMonthRange, pickMonth } from '../time/month'
import { api, guestHeaders } from './client'
import { apiError, type SaveResult, toSaveResult } from './result'
import type { BookingCreated, GuestBooking, PublicProfile, Slot } from './types'

/**
 * Longest range one slots request may span. Keep it equal to `MAX_SLOT_RANGE_DAYS` in
 * apps/api/src/public-booking/public-booking.service.ts: a longer range is rejected with 400.
 */
const MAX_RANGE_DAYS = 42

const DAY_MS = 86_400_000

/**
 * The owner's public profile, or null for an unknown slug. Rarely changes, so it is cached.
 * Cached results are shared by all guests, so this call carries no guest IP.
 */
export const getPublicProfile = async (slug: string): Promise<PublicProfile | null> => {
  'use cache'
  cacheLife('minutes')

  const { data, error, response } = await api.GET('/public/users/{slug}', {
    params: { path: { slug } },
  })
  if (response.status === 404) return null
  if (!data) throw apiError('Loading the profile', response.status, error)
  return data
}

export type MonthSlots =
  | {
      status: 'ok'
      /** The month fetched, "YYYY-MM": the one asked for, kept within the months any guest can book (see `pickMonth`). */
      month: string
      /** Free slots of the month, padded by a day on each side (see `paddedMonthRange`). */
      slots: Slot[]
      /** The first free slot after the month, looked up only when the month may have none. */
      nextSlot: Slot | null
    }
  | { status: 'not-found' }
  | { status: 'rate-limited' }

/**
 * Free slots of one month for the booking page's calendar. Always fresh. When the month may be
 * empty for the guest, also finds the first free slot after it, so the page can jump there.
 */
export const getMonthSlots = async (
  slug: string,
  requested: string | null,
  horizonDays: number,
): Promise<MonthSlots> => {
  await connection() // read the current time per request, not at build time
  const now = Date.now()
  const month = pickMonth(requested, now, horizonDays)
  const { start, end } = paddedMonthRange(month)

  const result = await fetchSlots(slug, Math.max(start, now), end)
  if (result.status !== 'ok') return result

  // A slot a day into the month is in the guest's month or after it, in any time zone, so
  // the page has something to show or to jump to without another request.
  const dayIntoMonth = start + 2 * DAY_MS
  if (result.slots.some((slot) => Date.parse(slot.startsAt) >= dayIntoMonth)) {
    return { status: 'ok', month, slots: result.slots, nextSlot: null }
  }
  const next = await findFirstSlot(slug, end, now + (horizonDays + 1) * DAY_MS)
  if (next.status !== 'ok') return next
  return { status: 'ok', month, slots: result.slots, nextSlot: next.slot }
}

/**
 * The first free slot between two instants (null when there is none), asked for in ranges the
 * API allows: at most three for the longest horizon. A 429 is passed on, not taken for "none".
 */
const findFirstSlot = async (
  slug: string,
  from: number,
  until: number,
): Promise<{ status: 'ok'; slot: Slot | null } | Exclude<SlotsResult, { status: 'ok' }>> => {
  for (let start = from; start < until; start += MAX_RANGE_DAYS * DAY_MS) {
    const result = await fetchSlots(slug, start, Math.min(start + MAX_RANGE_DAYS * DAY_MS, until))
    if (result.status !== 'ok') return result
    if (result.slots[0]) return { status: 'ok', slot: result.slots[0] }
  }
  return { status: 'ok', slot: null }
}

type SlotsResult =
  | { status: 'ok'; slots: Slot[] }
  | { status: 'not-found' }
  | { status: 'rate-limited' }

const fetchSlots = async (slug: string, from: number, to: number): Promise<SlotsResult> => {
  const { data, error, response } = await api.GET('/public/users/{slug}/slots', {
    headers: await guestHeaders(),
    params: {
      path: { slug },
      query: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    },
  })
  if (response.status === 404) return { status: 'not-found' }
  if (response.status === 429) return { status: 'rate-limited' }
  if (!data) throw apiError('Loading slots', response.status, error)
  return { status: 'ok', slots: data }
}

export type GuestBookingResult =
  | { status: 'ok'; booking: GuestBooking }
  | { status: 'not-found' }
  | { status: 'rate-limited' }

/** The guest's booking behind their cancel link. Never cached: it holds the guest's details. */
export const getGuestBooking = async (token: string): Promise<GuestBookingResult> => {
  const { data, error, response } = await api.GET('/public/bookings/{token}', {
    headers: await guestHeaders(),
    params: { path: { token } },
  })
  if (data) return { status: 'ok', booking: data }
  if (response.status === 404) return { status: 'not-found' }
  if (response.status === 429) return { status: 'rate-limited' }
  throw apiError('Loading the booking', response.status, error)
}

export type BookingInput = {
  startsAt: string
  guestName: string
  guestEmail: string
  guestTimezone?: string
}

/** Books a free slot for a guest. A 409 means someone else took the slot first. */
export const createBooking = async (
  slug: string,
  body: BookingInput,
): Promise<SaveResult<BookingCreated>> => {
  const headers = await guestHeaders()
  return toSaveResult(
    'Booking',
    api.POST('/public/users/{slug}/bookings', { headers, params: { path: { slug } }, body }),
  )
}

/** Cancels the guest's booking if it has not started yet. */
export const cancelGuestBooking = async (token: string): Promise<SaveResult<GuestBooking>> => {
  const headers = await guestHeaders()
  return toSaveResult(
    'Cancelling the booking',
    api.POST('/public/bookings/{token}/cancel', { headers, params: { path: { token } } }),
  )
}
