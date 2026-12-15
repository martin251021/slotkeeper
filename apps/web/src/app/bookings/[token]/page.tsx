import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { getGuestBooking } from '@/lib/api/public-booking'
import { GuestBooking } from './_components/guest-booking'

export const metadata: Metadata = {
  title: 'Your booking · Slotkeeper',
  // The address is the guest's secret link; keep it out of search engines.
  robots: { index: false, follow: false },
}

/** The guest's own booking, reached through the link shown after booking. No sign-in. */
export default function GuestBookingPage({ params }: PageProps<'/bookings/[token]'>) {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-4 py-12 sm:px-6">
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-muted" />}>
        <Booking params={params} />
      </Suspense>
    </main>
  )
}

async function Booking({ params }: Pick<PageProps<'/bookings/[token]'>, 'params'>) {
  const { token } = await params
  const result = await getGuestBooking(token)
  if (result.status === 'not-found') notFound()
  if (result.status === 'rate-limited') {
    return (
      <Card>
        <CardContent className="text-muted-foreground">
          Too many requests. Please wait a minute and reload the page.
        </CardContent>
      </Card>
    )
  }
  return <GuestBooking token={token} booking={result.booking} />
}
