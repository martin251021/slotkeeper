/**
 * The web app talks to the API only from the server (Server Components and
 * Server Actions). The browser never calls the API directly, so there are no
 * cross-site cookies to deal with and no CORS in production.
 */
import 'server-only'
import { headers } from 'next/headers'
import createClient from 'openapi-fetch'
import type { paths } from './schema'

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
export const guestHeaders = async (): Promise<Record<string, string>> => {
  const incoming = await headers()
  const ip = incoming.get('x-forwarded-for')?.split(',')[0]?.trim() || incoming.get('x-real-ip')
  return ip ? { 'x-client-ip': ip } : {}
}
