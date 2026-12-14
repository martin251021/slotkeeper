'use server'

import { redirect } from 'next/navigation'
import { saveAvailability } from '@/lib/api/owner'
import { failureMessage } from '@/lib/api/result'
import type { AvailabilityWindow } from '@/lib/api/types'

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
  return { status: 'error', message: saveFailure(result) }
}

/** Onboarding step 2: the first save of the hours finishes onboarding; then the link to share. */
export async function finishOnboarding(
  _previous: ScheduleState,
  rules: AvailabilityWindow[],
): Promise<ScheduleState> {
  const result = await saveAvailability(rules)
  if (result.ok) redirect('/onboarding/share')
  return { status: 'error', message: saveFailure(result) }
}

const saveFailure = (result: Parameters<typeof failureMessage>[0]): string => {
  // 400: invalid windows or overlaps, or an empty week before onboarding is finished.
  return failureMessage(result, 'Saving the availability', {
    fallback: 'Your hours could not be saved. Please try again in a moment.',
    shown: [400],
  })
}
