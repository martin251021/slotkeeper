import 'server-only'
import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import { api, apiError, guestHeaders, type PublicProfile, type Slot } from './api'

/** How far ahead the booking page lists slots; matches the API's default horizon. */
const LISTED_DAYS = 14

/**
 * The owner's public profile, or null for an unknown slug. Rarely changes, so it is cached.
 * Cached results are shared by all guests, so this call carries no guest IP.
 */
export async function getPublicProfile(slug: string): Promise<PublicProfile | null> {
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

/** Free slots from now until the end of the booking horizon. Always fresh. */
export async function getUpcomingSlots(slug: string): Promise<UpcomingSlots> {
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
