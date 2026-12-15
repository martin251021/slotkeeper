/**
 * How the Data Access Layer reports failures: reads throw `apiError`, writes return a
 * `SaveResult`, and Server Actions turn a failed one into a message with `failureMessage`.
 */
import 'server-only'

/** Shown to guests when the API's rate limit answers 429. */
export const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a minute and try again.'

/** The outcome of a request that changes something. Network errors come back as status 0. */
export type SaveResult<T> = { ok: true; data: T } | { ok: false; status: number; error: unknown }

export type FailureMessages = {
  /** Shown for every other failure. Those are unexpected, so they are logged. */
  fallback: string
  /** Statuses where the API's own message is shown, e.g. validation errors (400). */
  shown?: number[]
  /** Fixed messages for statuses that mean something to the user, e.g. 429. */
  messages?: Record<number, string>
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
