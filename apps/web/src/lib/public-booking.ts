import 'server-only'
import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import {
  api,
  apiError,
  type BookingCreated,
  type GuestBooking,
  guestHeaders,
  type PublicProfile,
  type SaveResult,
  type Slot,
  toSaveResult,
} from './api'

/**
 * How far ahead the booking page asks for slots: the most one request of the API allows
 * (31 days, with the extra day below). The owner's booking horizon cuts the list in the API.
 */
const LISTED_DAYS = 30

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

export type UpcomingSlots =
  | { status: 'ok'; slots: Slot[] }
  | { status: 'not-found' }
  | { status: 'rate-limited' }

/** Free slots from now until the owner's booking horizon, at most 30 days. Always fresh. */
export const getUpcomingSlots = async (slug: string): Promise<UpcomingSlots> => {
  await connection() // read the current time per request, not at build time
  const now = Date.now()

  const { data, error, response } = await api.GET('/public/users/{slug}/slots', {
    headers: await guestHeaders(),
    params: {
      path: { slug },
      query: {
        from: new Date(now).toISOString(),
        // One extra day so the last listed day is complete in any time zone.
        to: new Date(now + (LISTED_DAYS + 1) * 86_400_000).toISOString(),
      },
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
