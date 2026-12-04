'use server'

import { redirect } from 'next/navigation'
import { apiError, apiErrorMessage } from '@/lib/api'
import { type OwnerProfileInput, saveOwnerProfile } from '@/lib/owner'

export type ProfileFormState =
  | { status: 'idle' }
  // The submitted values come back so the form can show them again after an error.
  | { status: 'error'; message: string; values: OwnerProfileInput }

const TRY_AGAIN = 'Your profile could not be saved. Please try again in a moment.'

/** Saves the profile through the API, then opens the dashboard. */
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
  if (result.ok) redirect('/dashboard')

  if (result.status === 400 || result.status === 409) {
    return { status: 'error', message: apiErrorMessage(result.error, TRY_AGAIN), values }
  }
  if (result.status !== 0)
    console.error(apiError('Saving the profile', result.status, result.error).message)
  return { status: 'error', message: TRY_AGAIN, values }
}
