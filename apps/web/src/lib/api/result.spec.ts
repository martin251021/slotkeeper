import { afterAll, afterEach, describe, expect, it, vi } from 'vitest'
import { failureMessage } from './result'

// result.ts is server-only; the guard package throws outside the React server build.
vi.mock('server-only', () => ({}))

const options = {
  fallback: 'Please try again.',
  shown: [400],
  messages: { 429: 'Too many attempts.' },
}

describe('failureMessage', () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  afterEach(() => log.mockClear())
  afterAll(() => log.mockRestore())

  it('uses the fixed message for its status without logging', () => {
    expect(failureMessage({ status: 429, error: {} }, 'Booking', options)).toBe(
      'Too many attempts.',
    )
    expect(log).not.toHaveBeenCalled()
  })

  it("shows the API's message for a shown status without logging", () => {
    const error = { message: ['name must not be empty', 'email must be an email'] }
    expect(failureMessage({ status: 400, error }, 'Booking', options)).toBe(
      'name must not be empty. email must be an email',
    )
    expect(log).not.toHaveBeenCalled()
  })

  it('falls back when a shown status carries no message', () => {
    expect(failureMessage({ status: 400, error: null }, 'Booking', options)).toBe(
      'Please try again.',
    )
  })

  it('logs any other status and shows the fallback', () => {
    const error = { message: 'Internal server error' }
    expect(failureMessage({ status: 500, error }, 'Booking', options)).toBe('Please try again.')
    expect(log).toHaveBeenCalledWith('Booking failed with 500: Internal server error')
  })

  it('does not log an unreachable API again (status 0)', () => {
    expect(failureMessage({ status: 0, error: null }, 'Booking', options)).toBe('Please try again.')
    expect(log).not.toHaveBeenCalled()
  })
})
