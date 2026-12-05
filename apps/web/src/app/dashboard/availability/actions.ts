'use server'

import { apiError, apiErrorMessage } from '@/lib/api'
import { type AvailabilityWindow, saveAvailability } from '@/lib/owner'

export type ScheduleState =
  | { status: 'idle' }
  | { status: 'saved'; rules: AvailabilityWindow[] }
  | { status: 'error'; message: string }

const TRY_AGAIN = 'Your hours could not be saved. Please try again in a moment.'

/** Saves the whole weekly schedule through the API. */
export async function saveSchedule(
  _previous: ScheduleState,
  rules: AvailabilityWindow[],
): Promise<ScheduleState> {
  const result = await saveAvailability(rules)
  if (result.ok) return { status: 'saved', rules: result.data }
  if (result.status === 400) {
    return { status: 'error', message: apiErrorMessage(result.error, TRY_AGAIN) }
  }
  if (result.status !== 0) {
    console.error(apiError('Saving the availability', result.status, result.error).message)
  }
  return { status: 'error', message: TRY_AGAIN }
}
