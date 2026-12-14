import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { getAvailability, getOwnerProfile } from '@/lib/api/owner'
import { signInEnabled } from '@/lib/clerk'
import { AvailabilityCard } from '../_components/availability-card'

export const metadata: Metadata = { title: 'Available hours · Slotkeeper' }

/** The owner's weekly hours; guests can book slots within them. */
export default function AvailabilityPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
        ← Dashboard
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <Availability />
      </Suspense>
    </main>
  )
}

async function Availability() {
  // Signed-out visitors are sent to sign-in here, owners who did not finish onboarding back to it.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'needs-hours') redirect('/onboarding/hours')

  const rules = await getAvailability()
  return <AvailabilityCard timezone={result.profile.timezone} rules={rules} />
}
