'use server'

import { failureMessage } from '@/lib/api'
import { type AvailabilityWindow, saveAvailability } from '@/lib/owner'

export type ScheduleState =
  | { status: 'idle' }
  | { status: 'saved'; rules: AvailabilityWindow[] }
  | { status: 'error'; message: string }

/** Saves the whole weekly schedule through the API. */
export async function saveSchedule(
  _previous: ScheduleState,
  rules: AvailabilityWindow[],
): Promise<ScheduleState> {
  const result = await saveAvailability(rules)
  if (result.ok) return { status: 'saved', rules: result.data }
  const message = failureMessage(result, 'Saving the availability', {
    fallback: 'Your hours could not be saved. Please try again in a moment.',
    shown: [400],
  })
  return { status: 'error', message }
}
