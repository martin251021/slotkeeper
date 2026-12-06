import Link from 'next/link'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { AvailabilityWindow, OwnerProfile } from '@/lib/owner'
import { summarizeSchedule } from '@/lib/schedule'
import { BookingList, type ListBooking } from './booking-list'

/** How many upcoming bookings the dashboard shows; the rest are on /dashboard/bookings. */
const DASHBOARD_BOOKINGS = 5

type Props = {
  profile: OwnerProfile
  upcoming: ListBooking[]
  rules: AvailabilityWindow[]
  /** The site's origin, for the booking page link in "Email the guest". */
  origin: string
  /** The read-only demo at /demo: links lead to the demo's pages. */
  demo?: boolean
}

/** The cards of the owner dashboard, shared by /dashboard and the demo at /demo. */
export function DashboardCards({ profile, upcoming, rules, origin, demo = false }: Props) {
  const hours = summarizeSchedule(rules)
  // Cancelled bookings stay in the list (with "Email the guest"), but are not counted.
  const confirmed = upcoming.filter((booking) => booking.status === 'confirmed').length
  const base = demo ? '/demo' : '/dashboard'

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>{demo ? 'The booking page' : 'Your booking page'}</CardTitle>
          <CardDescription>
            {demo
              ? 'Try booking a slot. It then appears in the demo bookings with its time and status, without your name or email.'
              : 'Share this link with the people who book you.'}
          </CardDescription>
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
              readOnly={demo}
            />
          )}
          <Link href={`${base}/bookings`} className="font-medium underline underline-offset-4">
            See all bookings
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Available hours</CardTitle>
          <CardDescription>
            {hours.length > 0
              ? `Guests can book ${demo ? 'slots' : 'you'} within these hours every week.`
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
          <Link href={`${base}/availability`} className="font-medium underline underline-offset-4">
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
