import 'server-only'

export const TOO_MANY_ATTEMPTS = 'Too many attempts. Please wait a minute and try again.'

/** Network errors come back as status 0. */
export type SaveResult<T> = { ok: true; data: T } | { ok: false; status: number; error: unknown }

export type FailureMessages = {
  /** Shown for every other status. Those are unexpected, so they are logged. */
  fallback: string
  /** Statuses whose API message is shown, e.g. validation errors (400). */
  shown?: number[]
  messages?: Record<number, string>
}

/** A 401 about the internal key almost always means a missing or mismatched key. */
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

/** Logs only failures the user cannot fix: statuses neither in `messages` nor in `shown`. */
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
