/**
 * The web app talks to the API only from the server (Server Components and
 * Server Actions). The browser never calls the API directly, so there are no
 * cross-site cookies to deal with and no CORS in production.
 */
import 'server-only'
import createClient from 'openapi-fetch'
import type { components, paths } from './api-schema'

const API_URL = process.env.API_URL ?? 'http://localhost:4000'

/**
 * Typed client generated from the API's OpenAPI document (`pnpm api:types`).
 * Paths, parameters and response bodies are checked against apps/api/openapi.json.
 */
export const api = createClient<paths>({ baseUrl: API_URL })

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
