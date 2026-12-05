import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getAvailability, getOwnerProfile } from '@/lib/owner'
import { SUGGESTED_SCHEDULE } from '@/lib/schedule'
import { AvailabilityEditor } from './_components/availability-editor'

export const metadata: Metadata = { title: 'Available hours · Slotkeeper' }

/** The owner's weekly hours; guests can book slots within them. */
export default function AvailabilityPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
        ← Dashboard
      </Link>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Availability />
      </Suspense>
    </main>
  )
}

async function Availability() {
  // Signed-out visitors are sent to sign-in here, owners without a profile to onboarding.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'not-onboarded') redirect('/onboarding')

  const rules = await getAvailability()
  const suggested = rules.length === 0
  return (
    <Card>
      <CardHeader>
        <CardTitle>Available hours</CardTitle>
        <CardDescription>
          Every week, guests can book you within these hours. Times are in{' '}
          {result.profile.timezone.replaceAll('_', ' ')}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AvailabilityEditor
          initial={suggested ? SUGGESTED_SCHEDULE : rules}
          suggested={suggested}
        />
      </CardContent>
    </Card>
  )
}
