import { currentUser } from '@clerk/nextjs/server'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { ProfileForm } from '@/components/profile-form/profile-form'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getOwnerProfile } from '@/lib/api/owner'
import type { OwnerProfile } from '@/lib/api/types'
import { saveProfile } from './actions'

export const metadata: Metadata = { title: 'Set up your booking page · Slotkeeper' }

/**
 * Onboarding step 1, after sign-up: the owner picks a name, an address and a time zone.
 * Until the hours are saved (step 2), the owner can come back here and change them.
 */
export default function OnboardingPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Onboarding />
    </Suspense>
  )
}

async function Onboarding() {
  // Signed-out visitors are sent to sign-in here; owners who finished onboarding to the dashboard.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'ok') redirect('/dashboard')

  return (
    <Card>
      <CardHeader>
        <CardTitle>Set up your booking page</CardTitle>
        <CardDescription>You can change all of this later.</CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm
          action={saveProfile}
          submitLabel="Continue"
          initial={
            result.status === 'needs-hours'
              ? savedProfile(result.profile)
              : await suggestedProfile()
          }
          timezones={Intl.supportedValuesOf('timeZone')}
        />
      </CardContent>
    </Card>
  )
}

/** The saved profile, when the owner comes back from step 2. */
const savedProfile = ({
  name,
  slug,
  timezone,
  slotDurationMinutes,
  locationKind,
  locationDetails,
}: OwnerProfile) => {
  return { name, slug, timezone, slotDurationMinutes, locationKind, locationDetails }
}

/** Suggestions from the Clerk account for a new profile; the time zone comes from the browser. */
const suggestedProfile = async () => {
  const user = await currentUser()
  const name = user?.fullName ?? user?.username ?? ''
  return { name, slug: toSlug(name || user?.primaryEmailAddress?.emailAddress || '') }
}

/** "Jana Nováková" → "jana-novakova"; the email's local part when there is no name. */
const toSlug = (text: string): string => {
  const slug = text
    .split('@')[0]
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return slug.length >= 3 ? slug : ''
}
