'use server'

import { refresh } from 'next/cache'
import { apiError } from '@/lib/api'
import { cancelBooking } from '@/lib/owner'

export type CancelState = { status: 'idle' } | { status: 'error'; message: string }

/** Cancels one of the owner's bookings; on success the page shows it as cancelled. */
export async function cancelBookingAction(id: string): Promise<CancelState> {
  const result = await cancelBooking(id)
  if (result.ok) {
    refresh()
    return { status: 'idle' }
  }
  // The list was out of date. No refresh here: it would remove the Cancel button together
  // with this message; the list catches up on the next visit.
  if (result.status === 409) {
    return { status: 'error', message: 'This booking has already started.' }
  }
  if (result.status === 404) {
    return { status: 'error', message: 'This booking no longer exists.' }
  }
  if (result.status !== 0) {
    console.error(apiError('Cancelling a booking', result.status, result.error).message)
  }
  return { status: 'error', message: 'The booking could not be cancelled. Please try again.' }
}
