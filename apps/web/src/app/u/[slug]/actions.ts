'use server'

import { refresh } from 'next/cache'
import { createBooking } from '@/lib/api/public-booking'
import { failureMessage, TOO_MANY_ATTEMPTS } from '@/lib/api/result'
import type { BookingCreated } from '@/lib/api/types'

export type GuestValues = { guestName: string; guestEmail: string }

export type BookingState =
  | { status: 'idle' }
  | { status: 'booked'; booking: BookingCreated }
  | { status: 'taken' }
  // The submitted values come back so the form can show them again after an error.
  | { status: 'error'; message: string; values: GuestValues }

/** Books a slot through the API. The guest's browser never talks to the API itself. */
export async function bookSlot(
  slug: string,
  _previous: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const values: GuestValues = {
    guestName: String(formData.get('guestName') ?? ''),
    guestEmail: String(formData.get('guestEmail') ?? ''),
  }
  const result = await createBooking(slug, {
    startsAt: String(formData.get('startsAt') ?? ''),
    // Optional: without it, emails to the guest use the owner's time zone.
    guestTimezone: String(formData.get('guestTimezone') ?? '') || undefined,
    ...values,
  })
  if (result.ok) {
    refresh() // the booked slot disappears from the list
    return { status: 'booked', booking: result.data }
  }
  if (result.status === 409) {
    refresh()
    return { status: 'taken' }
  }
  const message = failureMessage(result, 'Booking', {
    fallback: 'The booking could not be completed. Please try again in a moment.',
    shown: [400],
    messages: { 429: TOO_MANY_ATTEMPTS },
  })
  return { status: 'error', message, values }
}
