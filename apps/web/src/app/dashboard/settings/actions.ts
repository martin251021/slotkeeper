'use server'

import { refresh } from 'next/cache'
import type { ProfileFormState } from '@/components/profile-form/profile-form'
import { failureMessage } from '@/lib/api'
import { saveOwnerProfile } from '@/lib/owner'
import { profileFromForm } from '@/lib/profile'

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
