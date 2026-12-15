'use server'

import { redirect } from 'next/navigation'
import type { ProfileFormState } from '@/components/profile-form/profile-form'
import { saveOwnerProfile } from '@/lib/api/owner'
import { failureMessage } from '@/lib/api/result'
import { profileFromForm } from '@/lib/profile'

/** Saves the profile through the API, then opens the next onboarding step. */
export async function saveProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const values = profileFromForm(formData)
  const result = await saveOwnerProfile(values)
  if (result.ok) redirect('/onboarding/hours')

  // 400: invalid input, 409: the slug is taken.
  const message = failureMessage(result, 'Saving the profile', {
    fallback: 'Your profile could not be saved. Please try again in a moment.',
    shown: [400, 409],
  })
  return { status: 'error', message, values }
}
