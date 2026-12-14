'use server'

import { refresh } from 'next/cache'
import { cancelBooking } from '@/lib/api/owner'
import { failureMessage } from '@/lib/api/result'

export type CancelState = { status: 'idle' } | { status: 'error'; message: string }

/** Cancels one of the owner's bookings; on success the page shows it as cancelled. */
export async function cancelBookingAction(id: string): Promise<CancelState> {
  const result = await cancelBooking(id)
  if (result.ok) {
    refresh()
    return { status: 'idle' }
  }
  // 404 and 409 mean the list was out of date. No refresh here: it would remove the Cancel
  // button together with this message; the list catches up on the next visit.
  const message = failureMessage(result, 'Cancelling a booking', {
    fallback: 'The booking could not be cancelled. Please try again.',
    messages: {
      404: 'This booking no longer exists.',
      409: 'This booking has already started.',
    },
  })
  return { status: 'error', message }
}
