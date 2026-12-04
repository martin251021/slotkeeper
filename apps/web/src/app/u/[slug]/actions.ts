'use server'

import { refresh } from 'next/cache'
import { api, apiError, type BookingCreated, guestHeaders } from '@/lib/api'

export type GuestValues = { guestName: string; guestEmail: string }

export type BookingState =
  | { status: 'idle' }
  | { status: 'booked'; booking: BookingCreated }
  | { status: 'taken' }
  // The submitted values come back so the form can show them again after an error.
  | { status: 'error'; message: string; values: GuestValues }

const TRY_AGAIN = 'The booking could not be completed. Please try again in a moment.'
const TOO_MANY = 'Too many attempts. Please wait a minute and try again.'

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
  const result = await api
    .POST('/public/users/{slug}/bookings', {
      headers: await guestHeaders(),
      params: { path: { slug } },
      body: {
        startsAt: String(formData.get('startsAt') ?? ''),
        ...values,
      },
    })
    .catch((error: unknown) => {
      console.error('Booking request failed', error) // API unreachable
      return null
    })
  if (!result) return { status: 'error', message: TRY_AGAIN, values }

  const { data, error, response } = result
  if (data) {
    refresh() // the booked slot disappears from the list
    return { status: 'booked', booking: data }
  }
  if (response.status === 409) {
    refresh()
    return { status: 'taken' }
  }
  if (response.status === 429) {
    return { status: 'error', message: TOO_MANY, values }
  }
  if (response.status === 400) {
    return { status: 'error', message: errorMessage(error), values }
  }
  console.error(apiError('Booking', response.status).message, error)
  return { status: 'error', message: TRY_AGAIN, values }
}

/** Nest returns `message` as a string or, for validation errors, a list of strings. */
function errorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | undefined)?.message
  if (Array.isArray(message)) return message.join('. ')
  return typeof message === 'string' ? message : 'Please check the form and try again.'
}
