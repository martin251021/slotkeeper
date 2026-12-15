import 'server-only'
import { auth } from '@clerk/nextjs/server'
import { api } from './client'
import { apiError, type SaveResult, toSaveResult } from './result'
import type {
  AvailabilityWindow,
  BookingRules,
  OwnerBooking,
  OwnerProfile,
  OwnerProfileInput,
} from './types'

/** Onboarding has two steps: the profile (`/onboarding`), then the hours (`/onboarding/hours`). */
export type OwnerProfileResult =
  | { status: 'ok'; profile: OwnerProfile }
  | { status: 'needs-profile' }
  | { status: 'needs-hours'; profile: OwnerProfile }
  // The API has owner sign-in off (no CLERK_JWT_KEY), e.g. while a deployment is set up.
  | { status: 'unavailable' }

const ownerHeaders = async (): Promise<{ authorization: string }> => {
  const { isAuthenticated, getToken, redirectToSignIn } = await auth()
  const token = isAuthenticated ? await getToken() : null
  if (!token) return redirectToSignIn()
  return { authorization: `Bearer ${token}` }
}

export const getOwnerProfile = async (): Promise<OwnerProfileResult> => {
  const { data, error, response } = await api.GET('/me', { headers: await ownerHeaders() })
  if (data) return { status: data.onboarded ? 'ok' : 'needs-hours', profile: data }
  if (response.status === 404) return { status: 'needs-profile' }
  if (response.status === 503) return { status: 'unavailable' }
  throw apiError('Loading the owner profile', response.status, error)
}

export const saveOwnerProfile = async (
  body: OwnerProfileInput,
): Promise<SaveResult<OwnerProfile>> => {
  const headers = await ownerHeaders()
  return toSaveResult('Saving the owner profile', api.PUT('/me', { headers, body }))
}

export const saveBookingRules = async (body: BookingRules): Promise<SaveResult<BookingRules>> => {
  const headers = await ownerHeaders()
  return toSaveResult('Saving the booking rules', api.PUT('/me/booking-rules', { headers, body }))
}

export const getAvailability = async (): Promise<AvailabilityWindow[]> => {
  const { data, error, response } = await api.GET('/me/availability', {
    headers: await ownerHeaders(),
  })
  if (!data) throw apiError('Loading the availability', response.status, error)
  return data.rules
}

/** Upcoming: not ended, soonest first. Past: latest first, at most 50. Cancelled ones included. */
export const getBookings = async (scope: 'upcoming' | 'past'): Promise<OwnerBooking[]> => {
  const { data, error, response } = await api.GET('/me/bookings', {
    headers: await ownerHeaders(),
    params: { query: { scope } },
  })
  if (!data) throw apiError('Loading the bookings', response.status, error)
  return data.bookings
}

export const cancelBooking = async (id: string): Promise<SaveResult<OwnerBooking>> => {
  const headers = await ownerHeaders()
  return toSaveResult(
    'Cancelling the booking',
    api.POST('/me/bookings/{id}/cancel', { headers, params: { path: { id } } }),
  )
}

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
