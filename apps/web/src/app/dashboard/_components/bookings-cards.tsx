import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { OwnerProfile } from '@/lib/owner'
import { BookingList, type ListBooking, type ListOwner } from './booking-list'

type Props = {
  profile: Pick<OwnerProfile, 'name' | 'timezone' | 'slug'>
  upcoming: ListBooking[]
  past: ListBooking[]
  /** The site's origin, for the booking page link in "Email the guest". */
  origin: string
  /** The read-only demo: Cancel is disabled. */
  readOnly?: boolean
}

/** Upcoming and past bookings, shared by /dashboard/bookings and /demo/bookings. */
export function BookingsCards({ profile, upcoming, past, origin, readOnly = false }: Props) {
  const { name, timezone, slug } = profile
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
            <BookingList bookings={upcoming} owner={owner} now={now} readOnly={readOnly} />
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
            <BookingList bookings={past} owner={owner} now={now} readOnly={readOnly} />
          ) : (
            <p className="text-sm text-muted-foreground">No past bookings yet.</p>
          )}
        </CardContent>
      </Card>
    </>
  )
}
