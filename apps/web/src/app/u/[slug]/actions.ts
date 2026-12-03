'use server'

import { refresh } from 'next/cache'
import { api, type BookingCreated } from '@/lib/api'

export type BookingState =
  | { status: 'idle' }
  | { status: 'booked'; booking: BookingCreated }
  | { status: 'taken' }
  | { status: 'invalid'; message: string }

/** Books a slot through the API. The guest's browser never talks to the API itself. */
export async function bookSlot(
  slug: string,
  _previous: BookingState,
  formData: FormData,
): Promise<BookingState> {
  const { data, error, response } = await api.POST('/public/users/{slug}/bookings', {
    params: { path: { slug } },
    body: {
      startsAt: String(formData.get('startsAt') ?? ''),
      guestName: String(formData.get('guestName') ?? ''),
      guestEmail: String(formData.get('guestEmail') ?? ''),
    },
  })

  if (data) {
    refresh() // the booked slot disappears from the list
    return { status: 'booked', booking: data }
  }
  if (response.status === 409) {
    refresh()
    return { status: 'taken' }
  }
  if (response.status === 400) {
    return { status: 'invalid', message: errorMessage(error) }
  }
  throw new Error(`Booking failed with ${response.status}`)
}

/** Nest returns `message` as a string or, for validation errors, a list of strings. */
function errorMessage(error: unknown): string {
  const message = (error as { message?: unknown } | undefined)?.message
  if (Array.isArray(message)) return message.join('. ')
  return typeof message === 'string' ? message : 'Please check the form and try again.'
}
