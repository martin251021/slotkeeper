import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { getBookings, getOwnerProfile } from '@/lib/api/owner'
import { signInEnabled } from '@/lib/clerk'
import { siteOrigin } from '@/lib/site'
import { BookingsCards } from '../_components/bookings-cards'

export const metadata: Metadata = { title: 'Bookings · Slotkeeper' }

/** The owner's upcoming and past bookings, grouped by day. */
export default function BookingsPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
        ← Dashboard
      </Link>
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Bookings />
      </Suspense>
    </main>
  )
}

async function Bookings() {
  // Signed-out visitors are sent to sign-in here, owners who did not finish onboarding back to it.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'needs-hours') redirect('/onboarding/hours')

  const [upcoming, past, origin] = await Promise.all([
    getBookings('upcoming'),
    getBookings('past'),
    siteOrigin(),
  ])
  return <BookingsCards profile={result.profile} upcoming={upcoming} past={past} origin={origin} />
}
