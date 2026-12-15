import 'server-only'
import { notFound } from 'next/navigation'
import { api, guestHeaders } from './client'
import { apiError } from './result'
import type { AvailabilityWindow, DemoBooking, OwnerProfile } from './types'

/**
 * A 404 means the demo owner is not seeded (only in a fresh local database). Anything
 * else, a 429 included, is an error: a visitor clicking around stays far below the limit.
 */
const unexpected = (action: string, response: Response, error: unknown): never => {
  if (response.status === 404) notFound()
  throw apiError(action, response.status, error)
}

export const getDemoProfile = async (): Promise<OwnerProfile> => {
  const { data, error, response } = await api.GET('/demo/profile', {
    headers: await guestHeaders(),
  })
  return data ?? unexpected('Loading the demo profile', response, error)
}

export const getDemoBookings = async (scope: 'upcoming' | 'past'): Promise<DemoBooking[]> => {
  const { data, error, response } = await api.GET('/demo/bookings', {
    headers: await guestHeaders(),
    params: { query: { scope } },
  })
  return data?.bookings ?? unexpected('Loading the demo bookings', response, error)
}

export const getDemoAvailability = async (): Promise<AvailabilityWindow[]> => {
  const { data, error, response } = await api.GET('/demo/availability', {
    headers: await guestHeaders(),
  })
  return data?.rules ?? unexpected('Loading the demo availability', response, error)
}
