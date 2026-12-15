'use server'

import { refresh } from 'next/cache'
import type { ProfileFormState } from '@/components/profile-form/profile-form'
import { saveBookingRules, saveOwnerProfile } from '@/lib/api/owner'
import { failureMessage } from '@/lib/api/result'
import { bookingRulesFromForm } from '@/lib/booking-rules'
import { profileFromForm } from '@/lib/profile'
import type { BookingRulesFormState } from './_components/booking-rules-form'

/** Saves the changed profile and stays on the page, which then shows the saved values. */
export async function saveSettings(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const values = profileFromForm(formData)
  const result = await saveOwnerProfile(values)
  if (result.ok) {
    refresh()
    return { status: 'saved' }
  }

  // 400: invalid input, 409: the slug is taken.
  const message = failureMessage(result, 'Saving the settings', {
    fallback: 'Your settings could not be saved. Please try again in a moment.',
    shown: [400, 409],
  })
  return { status: 'error', message, values }
}

/** Saves the booking rules and stays on the page. */
export async function saveRules(
  _previous: BookingRulesFormState,
  formData: FormData,
): Promise<BookingRulesFormState> {
  const result = await saveBookingRules(bookingRulesFromForm(formData))
  if (result.ok) {
    refresh()
    return { status: 'saved' }
  }
  const message = failureMessage(result, 'Saving the booking rules', {
    fallback: 'Your booking rules could not be saved. Please try again in a moment.',
    shown: [400],
  })
  return { status: 'error', message }
}
