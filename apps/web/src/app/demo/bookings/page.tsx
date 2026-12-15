import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { getDemoBookings, getDemoProfile } from '@/lib/api/demo'
import { siteOrigin } from '@/lib/site'
import { BookingsCards } from '../../dashboard/_components/bookings-cards'

export const metadata: Metadata = { title: 'Bookings · Demo · Slotkeeper' }

/** The demo owner's upcoming and past bookings, visitors' ones anonymized. Read-only. */
export default function DemoBookingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/demo" className="text-sm text-muted-foreground hover:underline">
        ← Demo dashboard
      </Link>
      <Suspense fallback={<PageSkeleton cards={2} />}>
        <Bookings />
      </Suspense>
    </main>
  )
}

async function Bookings() {
  const [profile, upcoming, past, origin] = await Promise.all([
    getDemoProfile(),
    getDemoBookings('upcoming'),
    getDemoBookings('past'),
    siteOrigin(),
  ])
  return (
    <BookingsCards profile={profile} upcoming={upcoming} past={past} origin={origin} readOnly />
  )
}
