'use server'

import { refresh } from 'next/cache'
import { cancelGuestBooking } from '@/lib/api/public-booking'
import { failureMessage, TOO_MANY_ATTEMPTS } from '@/lib/api/result'

export type GuestCancelState = { status: 'idle' } | { status: 'error'; message: string }

/** Cancels the guest's booking; the page then shows it as cancelled. */
export async function cancelGuestBookingAction(token: string): Promise<GuestCancelState> {
  const result = await cancelGuestBooking(token)
  // 404: gone meanwhile (e.g. the demo calendar was reset); the page then shows "not found".
  if (result.ok || result.status === 404) {
    refresh()
    return { status: 'idle' }
  }
  if (result.status === 409) {
    refresh()
    return { status: 'error', message: 'This booking has already started.' }
  }
  const message = failureMessage(result, 'Cancelling a guest booking', {
    fallback: 'The booking could not be cancelled. Please try again.',
    messages: { 429: TOO_MANY_ATTEMPTS },
  })
  return { status: 'error', message }
}
