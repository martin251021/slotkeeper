import { currentUser } from '@clerk/nextjs/server'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getOwnerProfile } from '@/lib/owner'
import { ProfileForm } from './_components/profile-form'

export const metadata: Metadata = { title: 'Set up your booking page · Slotkeeper' }

/** First visit after sign-up: the owner picks a name, an address and a time zone. */
export default function OnboardingPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-16">
      <Suspense fallback={<PageSkeleton />}>
        <Onboarding />
      </Suspense>
    </main>
  )
}

async function Onboarding() {
  // Signed-out visitors are sent to sign-in here; finished owners to the dashboard.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'ok') redirect('/dashboard')

  const user = await currentUser()
  const name = user?.fullName ?? user?.username ?? ''
  return (
    <Card>
      <CardHeader>
        <CardTitle>Set up your booking page</CardTitle>
        <CardDescription>You can change all of this later.</CardDescription>
      </CardHeader>
      <CardContent>
        <ProfileForm
          initial={{ name, slug: toSlug(name || user?.primaryEmailAddress?.emailAddress || '') }}
          timezones={Intl.supportedValuesOf('timeZone')}
        />
      </CardContent>
    </Card>
  )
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
