import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { ProfileForm } from '@/components/profile-form/profile-form'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getOwnerProfile } from '@/lib/owner'
import { ChangeEmail } from './_components/change-email'
import { saveSettings } from './actions'

export const metadata: Metadata = { title: 'Settings · Slotkeeper' }

/** The owner's profile from onboarding, to change later, and the email from the account. */
export default function SettingsPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
        ← Dashboard
      </Link>
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Settings />
      </Suspense>
    </main>
  )
}

async function Settings() {
  // Signed-out visitors are sent to sign-in here, owners who did not finish onboarding back to it.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'needs-hours') redirect('/onboarding/hours')
  const { name, slug, timezone, slotDurationMinutes, locationKind, locationDetails, email } =
    result.profile

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
          <CardDescription>
            Your name, booking page address, time zone, booking length and where you meet.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            action={saveSettings}
            submitLabel="Save"
            initial={{
              name,
              slug,
              timezone,
              slotDurationMinutes,
              locationKind,
              locationDetails,
            }}
            saved={{ slug, timezone }}
            timezones={Intl.supportedValuesOf('timeZone')}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Email</CardTitle>
          <CardDescription>Booking emails go to the primary email of your account.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="break-all">{email}</span>
          <ChangeEmail />
        </CardContent>
      </Card>
    </>
  )
}
