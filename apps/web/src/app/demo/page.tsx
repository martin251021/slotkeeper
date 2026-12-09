import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { signInEnabled } from '@/lib/clerk'
import { getDemoAvailability, getDemoBookings, getDemoProfile } from '@/lib/demo'
import { siteOrigin } from '@/lib/site'
import { DashboardCards } from '../dashboard/_components/dashboard-cards'

export const metadata: Metadata = { title: 'Demo dashboard · Slotkeeper' }

/**
 * The owner dashboard of the demo owner, for visitors who want to see the owner area
 * without signing in. Read-only: made-up sample bookings, plus visitors' bookings from
 * /u/demo with the time only.
 */
export default function DemoPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Suspense fallback={<PageSkeleton heading cards={4} />}>
        <Demo />
      </Suspense>
    </main>
  )
}

async function Demo() {
  const [profile, upcoming, rules, origin] = await Promise.all([
    getDemoProfile(),
    getDemoBookings('upcoming'),
    getDemoAvailability(),
    siteOrigin(),
  ])

  return (
    <>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Hi, {profile.name}</h1>
        <p className="text-sm text-muted-foreground">
          This is a demo of the owner dashboard, with made-up bookings and anonymized bookings from
          visitors. It is read-only.
          {signInEnabled && (
            <>
              {' '}
              <Link
                href="/dashboard"
                className="font-medium text-foreground underline underline-offset-4"
              >
                Create your own booking page
              </Link>{' '}
              to manage bookings and set your hours.
            </>
          )}
        </p>
      </header>

      <DashboardCards profile={profile} upcoming={upcoming} rules={rules} origin={origin} demo />
    </>
  )
}
