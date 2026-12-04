import { UserButton } from '@clerk/nextjs'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getOwnerProfile } from '@/lib/owner'

export const metadata: Metadata = { title: 'Dashboard · Slotkeeper' }

/** The owner's home. Availability and bookings get their own sections in the next steps. */
export default function DashboardPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  )
}

async function Dashboard() {
  // Signed-out visitors are sent to sign-in here, owners without a profile to onboarding.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'not-onboarded') redirect('/onboarding')
  const { profile } = result

  return (
    <>
      <header className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Hi, {profile.name}</h1>
        <UserButton />
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Your booking page</CardTitle>
          <CardDescription>Share this link with the people who book you.</CardDescription>
        </CardHeader>
        <CardContent>
          <Link href={`/u/${profile.slug}`} className="font-medium underline underline-offset-4">
            /u/{profile.slug}
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Time zone</dt>
            <dd>{profile.timezone.replaceAll('_', ' ')}</dd>
            <dt className="text-muted-foreground">Booking length</dt>
            <dd>{profile.slotDurationMinutes} minutes</dd>
            <dt className="text-muted-foreground">Email</dt>
            <dd>{profile.email}</dd>
          </dl>
        </CardContent>
      </Card>

      <p className="text-sm text-muted-foreground">
        Editing your available hours and seeing your bookings are coming next.
      </p>
    </>
  )
}
