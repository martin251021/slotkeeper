/**
 * The read-only demo of the owner area; no sign-in. Bookings are made-up samples only.
 * Like the owner's own calls in `owner.ts`, these return the data and throw otherwise.
 */
import 'server-only'
import { notFound } from 'next/navigation'
import { api, apiError, guestHeaders } from './api'
import type { AvailabilityWindow, OwnerBooking, OwnerProfile } from './owner'

/**
 * A 404 means the demo owner is not seeded (only in a fresh local database). Anything
 * else, a 429 included, is an error: a visitor clicking around stays far below the limit.
 */
function unexpected(action: string, response: Response, error: unknown): never {
  if (response.status === 404) notFound()
  throw apiError(action, response.status, error)
}

/** The demo owner's profile, as `getOwnerProfile` returns the signed-in owner's. */
export async function getDemoProfile(): Promise<OwnerProfile> {
  const { data, error, response } = await api.GET('/demo/profile', {
    headers: await guestHeaders(),
  })
  return data ?? unexpected('Loading the demo profile', response, error)
}

/** The demo owner's sample bookings, ordered and capped like `getBookings`. */
export async function getDemoBookings(scope: 'upcoming' | 'past'): Promise<OwnerBooking[]> {
  const { data, error, response } = await api.GET('/demo/bookings', {
    headers: await guestHeaders(),
    params: { query: { scope } },
  })
  return data?.bookings ?? unexpected('Loading the demo bookings', response, error)
}

/** The demo owner's weekly schedule. */
export async function getDemoAvailability(): Promise<AvailabilityWindow[]> {
  const { data, error, response } = await api.GET('/demo/availability', {
    headers: await guestHeaders(),
  })
  return data?.rules ?? unexpected('Loading the demo availability', response, error)
}
