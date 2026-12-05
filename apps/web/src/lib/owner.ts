/** API calls made for the signed-in owner (Clerk session token + internal key). */
import 'server-only'
import { auth } from '@clerk/nextjs/server'
import { api, apiError } from './api'
import type { components } from './api-schema'

export type OwnerProfile = components['schemas']['OwnerProfileDto']
export type OwnerProfileInput = components['schemas']['SaveOwnerProfileDto']
export type AvailabilityWindow = components['schemas']['AvailabilityWindowDto']
export type OwnerBooking = components['schemas']['OwnerBookingDto']

/**
 * The owner's session token for the API. Redirects to sign-in when nobody is signed in,
 * so every page and action that calls this is protected by it.
 */
async function ownerHeaders(): Promise<{ authorization: string }> {
  const { isAuthenticated, getToken, redirectToSignIn } = await auth()
  const token = isAuthenticated ? await getToken() : null
  if (!token) return redirectToSignIn()
  return { authorization: `Bearer ${token}` }
}

export type OwnerProfileResult =
  | { status: 'ok'; profile: OwnerProfile }
  | { status: 'not-onboarded' }
  // The API has owner sign-in off (no CLERK_JWT_KEY), e.g. while a deployment is set up.
  | { status: 'unavailable' }

/** The owner's profile; not-onboarded until onboarding is finished. */
export async function getOwnerProfile(): Promise<OwnerProfileResult> {
  const { data, error, response } = await api.GET('/me', { headers: await ownerHeaders() })
  if (data) return { status: 'ok', profile: data }
  if (response.status === 404) return { status: 'not-onboarded' }
  if (response.status === 503) return { status: 'unavailable' }
  throw apiError('Loading the owner profile', response.status, error)
}

/** The outcome of a save. Network errors come back as status 0. */
export type SaveResult<T> = { ok: true; data: T } | { ok: false; status: number; error: unknown }

/** Creates (onboarding) or updates the owner's profile. */
export async function saveOwnerProfile(body: OwnerProfileInput): Promise<SaveResult<OwnerProfile>> {
  const headers = await ownerHeaders()
  return toSaveResult('Saving the owner profile', api.PUT('/me', { headers, body }))
}

/** The owner's weekly schedule, sorted by day and start; empty until it is first saved. */
export async function getAvailability(): Promise<AvailabilityWindow[]> {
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
export async function getBookings(scope: 'upcoming' | 'past'): Promise<OwnerBooking[]> {
  const { data, error, response } = await api.GET('/me/bookings', {
    headers: await ownerHeaders(),
    params: { query: { scope } },
  })
  if (!data) throw apiError('Loading the bookings', response.status, error)
  return data.bookings
}

/** Replaces the owner's whole weekly schedule. */
export async function saveAvailability(
  rules: AvailabilityWindow[],
): Promise<SaveResult<AvailabilityWindow[]>> {
  const headers = await ownerHeaders()
  const result = await toSaveResult(
    'Saving the availability',
    api.PUT('/me/availability', { headers, body: { rules } }),
  )
  return result.ok ? { ok: true, data: result.data.rules } : result
}

async function toSaveResult<T>(
  action: string,
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<SaveResult<T>> {
  const result = await request.catch((error: unknown) => {
    console.error(`${action} failed`, error) // API unreachable
    return null
  })
  if (!result) return { ok: false, status: 0, error: null }
  if (result.data) return { ok: true, data: result.data }
  return { ok: false, status: result.response.status, error: result.error }
}
