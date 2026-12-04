/**
 * The web app talks to the API only from the server (Server Components and
 * Server Actions). The browser never calls the API directly, so there are no
 * cross-site cookies to deal with and no CORS in production.
 */
import 'server-only'
import { headers } from 'next/headers'
import createClient from 'openapi-fetch'
import type { components, paths } from './api-schema'

const API_URL = process.env.API_URL ?? 'http://localhost:4000'

/**
 * Typed client generated from the API's OpenAPI document (`pnpm api:types`).
 * Paths, parameters and response bodies are checked against apps/api/openapi.json.
 */
export const api = createClient<paths>({
  baseUrl: API_URL,
  // The API accepts only requests carrying the shared key (see apps/api common/internal-api).
  headers: { 'x-internal-key': process.env.INTERNAL_API_KEY },
})

/**
 * Header that tells the API which guest a request is made for, so its rate limits
 * count per guest. Vercel (and `next dev`) set x-forwarded-for to the client's IP.
 */
export async function guestHeaders(): Promise<Record<string, string>> {
  const incoming = await headers()
  const ip = incoming.get('x-forwarded-for')?.split(',')[0]?.trim() || incoming.get('x-real-ip')
  return ip ? { 'x-client-ip': ip } : {}
}

/** Error for an unexpected API status; 401 almost always means a missing or mismatched key. */
export function apiError(action: string, status: number): Error {
  const hint =
    status === 401
      ? ' — check that INTERNAL_API_KEY is set for the web app and equals the API value'
      : ''
  return new Error(`${action} failed with ${status}${hint}`)
}

export type PublicProfile = components['schemas']['PublicProfileDto']
export type Slot = components['schemas']['SlotDto']
export type BookingCreated = components['schemas']['BookingCreatedDto']

export type ApiHealth = { ok: boolean }

export async function getApiHealth(): Promise<ApiHealth> {
  try {
    const { response } = await api.GET('/health', { signal: AbortSignal.timeout(3000) })
    return { ok: response.ok }
  } catch {
    return { ok: false }
  }
}
