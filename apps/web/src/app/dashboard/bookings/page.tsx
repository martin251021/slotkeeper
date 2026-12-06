import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getBookings, getOwnerProfile } from '@/lib/owner'
import { siteOrigin } from '@/lib/site'
import { BookingList, type ListOwner } from '../_components/booking-list'

export const metadata: Metadata = { title: 'Bookings · Slotkeeper' }

/** The owner's upcoming and past bookings, grouped by day. */
export default function BookingsPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/dashboard" className="text-sm text-muted-foreground hover:underline">
        ← Dashboard
      </Link>
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <Bookings />
      </Suspense>
    </main>
  )
}

async function Bookings() {
  // Signed-out visitors are sent to sign-in here, owners without a profile to onboarding.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'not-onboarded') redirect('/onboarding')

  const { name, timezone, slug } = result.profile
  const [upcoming, past, origin] = await Promise.all([
    getBookings('upcoming'),
    getBookings('past'),
    siteOrigin(),
  ])
  const owner: ListOwner = { name, timeZone: timezone, bookingPageUrl: `${origin}/u/${slug}` }
  const now = new Date()

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Upcoming bookings</CardTitle>
          <CardDescription>Times are in {timezone.replaceAll('_', ' ')}.</CardDescription>
        </CardHeader>
        <CardContent>
          {upcoming.length > 0 ? (
            <BookingList bookings={upcoming} owner={owner} now={now} />
          ) : (
            <p className="text-sm text-muted-foreground">
              No upcoming bookings. Share{' '}
              <Link href={`/u/${slug}`} className="font-medium underline underline-offset-4">
                /u/{slug}
              </Link>{' '}
              to get some.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Past bookings</CardTitle>
          <CardDescription>The latest 50.</CardDescription>
        </CardHeader>
        <CardContent>
          {past.length > 0 ? (
            <BookingList bookings={past} owner={owner} now={now} />
          ) : (
            <p className="text-sm text-muted-foreground">No past bookings yet.</p>
          )}
        </CardContent>
      </Card>
    </>
  )
}
