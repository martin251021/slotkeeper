import 'server-only'
import { cacheLife } from 'next/cache'
import { connection } from 'next/server'
import { api, type PublicProfile, type Slot } from './api'

/** How far ahead the booking page lists slots; matches the API's default horizon. */
const LISTED_DAYS = 14

/** The owner's public profile, or null for an unknown slug. Rarely changes, so it is cached. */
export async function getPublicProfile(slug: string): Promise<PublicProfile | null> {
  'use cache'
  cacheLife('minutes')

  const { data, response } = await api.GET('/public/users/{slug}', {
    params: { path: { slug } },
  })
  if (response.status === 404) return null
  if (!data) throw new Error(`Loading the profile failed with ${response.status}`)
  return data
}

/** Free slots from now until the end of the booking horizon, or null for an unknown slug. Always fresh. */
export async function getUpcomingSlots(slug: string): Promise<Slot[] | null> {
  await connection() // read the current time per request, not at build time
  const now = Date.now()

  const { data, response } = await api.GET('/public/users/{slug}/slots', {
    params: {
      path: { slug },
      query: {
        from: new Date(now).toISOString(),
        // One extra day so the last listed day is complete in any time zone.
        to: new Date(now + (LISTED_DAYS + 1) * 86_400_000).toISOString(),
      },
    },
  })
  if (response.status === 404) return null
  if (!data) throw new Error(`Loading slots failed with ${response.status}`)
  return data
}
