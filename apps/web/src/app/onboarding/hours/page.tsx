import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { getAvailability, getOwnerProfile } from '@/lib/api/owner'
import { AvailabilityCard } from '../../dashboard/_components/availability-card'

export const metadata: Metadata = { title: 'Set your available hours · Slotkeeper' }

/** Onboarding step 2: the owner saves their weekly hours, so guests can book them right away. */
export default function OnboardingHoursPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OnboardingHours />
    </Suspense>
  )
}

async function OnboardingHours() {
  // Signed-out visitors are sent to sign-in here; owners go to the step they are at.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'ok') redirect('/dashboard')

  const rules = await getAvailability()
  return <AvailabilityCard timezone={result.profile.timezone} rules={rules} onboarding />
}
