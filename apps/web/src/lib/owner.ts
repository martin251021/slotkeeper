/** API calls made for the signed-in owner (Clerk session token + internal key). */
import 'server-only'
import { auth } from '@clerk/nextjs/server'
import { api, apiError, type SaveResult, toSaveResult } from './api'
import type { components } from './api-schema'
import type { BookingRules } from './booking-rules'

export type OwnerProfile = components['schemas']['OwnerProfileDto']
export type OwnerProfileInput = components['schemas']['SaveOwnerProfileDto']
export type AvailabilityWindow = components['schemas']['AvailabilityWindowDto']
export type OwnerBooking = components['schemas']['OwnerBookingDto']

/**
 * The owner's session token for the API. Redirects to sign-in when nobody is signed in,
 * so every page and action that calls this is protected by it.
 */
const ownerHeaders = async (): Promise<{ authorization: string }> => {
  const { isAuthenticated, getToken, redirectToSignIn } = await auth()
  const token = isAuthenticated ? await getToken() : null
  if (!token) return redirectToSignIn()
  return { authorization: `Bearer ${token}` }
}

/** Onboarding has two steps: the profile (`/onboarding`), then the hours (`/onboarding/hours`). */
export type OwnerProfileResult =
  | { status: 'ok'; profile: OwnerProfile }
  | { status: 'needs-profile' }
  | { status: 'needs-hours'; profile: OwnerProfile }
  // The API has owner sign-in off (no CLERK_JWT_KEY), e.g. while a deployment is set up.
  | { status: 'unavailable' }

/** The owner's profile, or the onboarding step that is still to do. */
export const getOwnerProfile = async (): Promise<OwnerProfileResult> => {
  const { data, error, response } = await api.GET('/me', { headers: await ownerHeaders() })
  if (data) return { status: data.onboarded ? 'ok' : 'needs-hours', profile: data }
  if (response.status === 404) return { status: 'needs-profile' }
  if (response.status === 503) return { status: 'unavailable' }
  throw apiError('Loading the owner profile', response.status, error)
}

/** Creates (onboarding) or updates the owner's profile. */
export const saveOwnerProfile = async (
  body: OwnerProfileInput,
): Promise<SaveResult<OwnerProfile>> => {
  const headers = await ownerHeaders()
  return toSaveResult('Saving the owner profile', api.PUT('/me', { headers, body }))
}

/** Saves how far ahead and how soon guests can book. They are read with the profile. */
export const saveBookingRules = async (body: BookingRules): Promise<SaveResult<BookingRules>> => {
  const headers = await ownerHeaders()
  return toSaveResult('Saving the booking rules', api.PUT('/me/booking-rules', { headers, body }))
}

/** The owner's weekly schedule, sorted by day and start; empty until it is first saved. */
export const getAvailability = async (): Promise<AvailabilityWindow[]> => {
  const { data, error, response } = await api.GET('/me/availability', {
    headers: await ownerHeaders(),
  })
  if (!data) throw apiError('Loading the availability', response.status, error)
  return data.rules
}

/**
 * The owner's bookings. Upcoming: not ended yet, soonest first. Past: ended, latest first,
 * at most 50. Cancelled bookings are included with their status.
 */
export const getBookings = async (scope: 'upcoming' | 'past'): Promise<OwnerBooking[]> => {
  const { data, error, response } = await api.GET('/me/bookings', {
    headers: await ownerHeaders(),
    params: { query: { scope } },
  })
  if (!data) throw apiError('Loading the bookings', response.status, error)
  return data.bookings
}

/** Cancels one of the owner's bookings that has not started yet. */
export const cancelBooking = async (id: string): Promise<SaveResult<OwnerBooking>> => {
  const headers = await ownerHeaders()
  return toSaveResult(
    'Cancelling the booking',
    api.POST('/me/bookings/{id}/cancel', { headers, params: { path: { id } } }),
  )
}

/** Replaces the owner's whole weekly schedule. */
export const saveAvailability = async (
  rules: AvailabilityWindow[],
): Promise<SaveResult<AvailabilityWindow[]>> => {
  const headers = await ownerHeaders()
  const result = await toSaveResult(
    'Saving the availability',
    api.PUT('/me/availability', { headers, body: { rules } }),
  )
  return result.ok ? { ok: true, data: result.data.rules } : result
}
