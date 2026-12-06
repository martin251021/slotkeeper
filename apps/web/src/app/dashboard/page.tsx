import { UserButton } from '@clerk/nextjs'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { getAvailability, getBookings, getOwnerProfile } from '@/lib/owner'
import { summarizeSchedule } from '@/lib/schedule'
import { siteOrigin } from '@/lib/site'
import { BookingList } from './_components/booking-list'

export const metadata: Metadata = { title: 'Dashboard · Slotkeeper' }

/** How many upcoming bookings the dashboard shows; the rest are on /dashboard/bookings. */
const DASHBOARD_BOOKINGS = 5

/** The owner's home: the booking page, upcoming bookings, available hours and settings. */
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
  const [rules, upcoming, origin] = await Promise.all([
    getAvailability(),
    getBookings('upcoming'),
    siteOrigin(),
  ])
  const hours = summarizeSchedule(rules)
  // Cancelled bookings stay in the list (with "Email the guest"), but are not counted.
  const confirmed = upcoming.filter((booking) => booking.status === 'confirmed').length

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
          <CardTitle>Upcoming bookings</CardTitle>
          <CardDescription>
            {upcoming.length > 0
              ? `${confirmed} confirmed. Times are in ${profile.timezone.replaceAll('_', ' ')}.`
              : 'No upcoming bookings yet.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          {upcoming.length > 0 && (
            <BookingList
              bookings={upcoming.slice(0, DASHBOARD_BOOKINGS)}
              owner={{
                name: profile.name,
                timeZone: profile.timezone,
                bookingPageUrl: `${origin}/u/${profile.slug}`,
              }}
              now={new Date()}
            />
          )}
          <Link href="/dashboard/bookings" className="font-medium underline underline-offset-4">
            See all bookings
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Available hours</CardTitle>
          <CardDescription>
            {hours.length > 0
              ? 'Guests can book you within these hours every week.'
              : 'No hours yet, so guests cannot book you.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3 text-sm">
          {hours.length > 0 && (
            <ul className="flex flex-col gap-1">
              {hours.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <Link href="/dashboard/availability" className="font-medium underline underline-offset-4">
            {hours.length > 0 ? 'Edit hours' : 'Set your hours'}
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
    </>
  )
}
