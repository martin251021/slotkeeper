'use server'

import { refresh } from 'next/cache'
import { apiError } from '@/lib/api'
import { cancelGuestBooking } from '@/lib/public-booking'

export type GuestCancelState = { status: 'idle' } | { status: 'error'; message: string }

/** Cancels the guest's booking; the page then shows it as cancelled. */
export async function cancelGuestBookingAction(token: string): Promise<GuestCancelState> {
  const result = await cancelGuestBooking(token)
  if (result.ok) {
    refresh()
    return { status: 'idle' }
  }
  if (result.status === 409) {
    refresh()
    return { status: 'error', message: 'This booking has already started.' }
  }
  // Gone meanwhile (e.g. the demo calendar was reset): the page then shows "not found".
  if (result.status === 404) {
    refresh()
    return { status: 'idle' }
  }
  if (result.status === 429) {
    return { status: 'error', message: 'Too many attempts. Please wait a minute and try again.' }
  }
  if (result.status !== 0) {
    console.error(apiError('Cancelling a guest booking', result.status, result.error).message)
  }
  return { status: 'error', message: 'The booking could not be cancelled. Please try again.' }
}
