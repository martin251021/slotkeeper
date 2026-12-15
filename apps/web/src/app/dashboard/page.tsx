import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { getAvailability, getBookings, getOwnerProfile } from '@/lib/api/owner'
import { signInEnabled } from '@/lib/clerk'
import { siteOrigin } from '@/lib/site'
import { DashboardCards } from './_components/dashboard-cards'

export const metadata: Metadata = { title: 'Dashboard · Slotkeeper' }

/** The owner's home: the booking page, upcoming bookings, available hours and settings. */
export default function DashboardPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Suspense fallback={<PageSkeleton heading cards={4} />}>
        <Dashboard />
      </Suspense>
    </main>
  )
}

async function Dashboard() {
  // Signed-out visitors are sent to sign-in here, owners who did not finish onboarding back to it.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'needs-hours') redirect('/onboarding/hours')
  const { profile } = result
  const [rules, upcoming, origin] = await Promise.all([
    getAvailability(),
    getBookings('upcoming'),
    siteOrigin(),
  ])

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Hi, {profile.name}</h1>

      <DashboardCards profile={profile} upcoming={upcoming} rules={rules} origin={origin} />
    </>
  )
}
