'use server'

import { redirect } from 'next/navigation'
import { failureMessage } from '@/lib/api'
import { type OwnerProfileInput, saveOwnerProfile } from '@/lib/owner'

export type ProfileFormState =
  | { status: 'idle' }
  // The submitted values come back so the form can show them again after an error.
  | { status: 'error'; message: string; values: OwnerProfileInput }

/** Saves the profile through the API, then opens the next onboarding step. */
export async function saveProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const values: OwnerProfileInput = {
    name: String(formData.get('name') ?? ''),
    slug: String(formData.get('slug') ?? '')
      .trim()
      .toLowerCase(),
    timezone: String(formData.get('timezone') ?? ''),
    slotDurationMinutes: Number(formData.get('slotDurationMinutes')) as 15 | 30 | 45 | 60,
  }

  const result = await saveOwnerProfile(values)
  if (result.ok) redirect('/onboarding/hours')

  // 400: invalid input, 409: the slug is taken.
  const message = failureMessage(result, 'Saving the profile', {
    fallback: 'Your profile could not be saved. Please try again in a moment.',
    shown: [400, 409],
  })
  return { status: 'error', message, values }
}
