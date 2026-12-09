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
export const guestHeaders = async (): Promise<Record<string, string>> => {
  const incoming = await headers()
  const ip = incoming.get('x-forwarded-for')?.split(',')[0]?.trim() || incoming.get('x-real-ip')
  return ip ? { 'x-client-ip': ip } : {}
}

/**
 * Error for an unexpected API status, with the API's own message when there is one.
 * A 401 about the internal key almost always means a missing or mismatched key.
 */
export const apiError = (action: string, status: number, body?: unknown): Error => {
  const message = apiErrorMessage(body, '')
  const hint = /internal API key/.test(message)
    ? ' — check that INTERNAL_API_KEY is set for the web app and equals the API value'
    : ''
  return new Error(`${action} failed with ${status}${message ? `: ${message}` : ''}${hint}`)
}

/** Nest returns `message` as a string or, for validation errors, a list of strings. */
export const apiErrorMessage = (error: unknown, fallback: string): string => {
  const message = (error as { message?: unknown } | undefined)?.message
  if (Array.isArray(message)) return message.join('. ')
  return typeof message === 'string' ? message : fallback
}

/** The outcome of a request that changes something. Network errors come back as status 0. */
export type SaveResult<T> = { ok: true; data: T } | { ok: false; status: number; error: unknown }

/** Turns an API call into a SaveResult; logs when the API cannot be reached. */
export const toSaveResult = async <T>(
  action: string,
  request: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<SaveResult<T>> => {
  const result = await request.catch((error: unknown) => {
    console.error(`${action} failed`, error) // API unreachable
    return null
  })
  if (!result) return { ok: false, status: 0, error: null }
  if (result.data) return { ok: true, data: result.data }
  return { ok: false, status: result.response.status, error: result.error }
}

/** Shown to guests when the API's rate limit answers 429. */
export const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a minute and try again.'

export type FailureMessages = {
  /** Shown for every other failure. Those are unexpected, so they are logged. */
  fallback: string
  /** Statuses where the API's own message is shown, e.g. validation errors (400). */
  shown?: number[]
  /** Fixed messages for statuses that mean something to the user, e.g. 429. */
  messages?: Record<number, string>
}

/**
 * The message a server action shows for a failed SaveResult. Logs only failures the user
 * cannot fix: statuses that are neither in `messages` nor in `shown`.
 */
export const failureMessage = (
  failure: { status: number; error: unknown },
  action: string,
  { fallback, shown = [], messages = {} }: FailureMessages,
): string => {
  const message = messages[failure.status]
  if (message) return message
  if (shown.includes(failure.status)) return apiErrorMessage(failure.error, fallback)
  // Status 0: the API could not be reached, and toSaveResult has logged that already.
  if (failure.status !== 0) console.error(apiError(action, failure.status, failure.error).message)
  return fallback
}

export type PublicProfile = components['schemas']['PublicProfileDto']
export type Slot = components['schemas']['SlotDto']
export type BookingCreated = components['schemas']['BookingCreatedDto']
export type GuestBooking = components['schemas']['GuestBookingDto']

export type ApiHealth = { ok: boolean }

export const getApiHealth = async (): Promise<ApiHealth> => {
  try {
    const { response } = await api.GET('/health', { signal: AbortSignal.timeout(3000) })
    return { ok: response.ok }
  } catch {
    return { ok: false }
  }
}
