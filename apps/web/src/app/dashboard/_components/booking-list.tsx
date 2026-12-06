import { Button } from '@/components/ui/button'
import { cancellationMailto, formatTimeRange, groupByDay, mailtoAddress } from '@/lib/bookings'
import type { OwnerBooking } from '@/lib/owner'
import { cn } from '@/lib/utils'
import { CancelBooking } from './cancel-booking'

/** What the list needs to know about the owner. */
export type ListOwner = {
  name: string
  /** Days and times are shown in it. */
  timeZone: string
  /** The owner's public page, offered to a guest whose booking was cancelled. */
  bookingPageUrl: string
}

type Props = {
  bookings: OwnerBooking[]
  owner: ListOwner
  now: Date
  /** The demo: the Cancel button is shown, but disabled. */
  readOnly?: boolean
}

/** Bookings under a heading per day: time, guest and their email, and what can be done. */
export function BookingList({ bookings, owner, now, readOnly = false }: Props) {
  return (
    <div className="flex flex-col gap-5">
      {groupByDay(bookings, owner.timeZone, now).map((day) => (
        <section key={day.key} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">{day.label}</h2>
          <ul className="flex flex-col divide-y rounded-lg ring-1 ring-foreground/10">
            {day.bookings.map((booking) => (
              <BookingRow
                key={booking.id}
                booking={booking}
                owner={owner}
                now={now}
                readOnly={readOnly}
              />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function BookingRow({
  booking,
  owner,
  now,
  readOnly,
}: {
  booking: OwnerBooking
  owner: ListOwner
  now: Date
  readOnly: boolean
}) {
  const cancelled = booking.status === 'cancelled'
  const upcoming = new Date(booking.startsAt) > now
  return (
    <li
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5',
        'px-3 py-2 text-sm',
        cancelled && 'text-muted-foreground',
      )}
    >
      <span
        className={cn(
          'row-span-2 self-center',
          'font-medium tabular-nums',
          cancelled && 'line-through',
        )}
      >
        {formatTimeRange(booking, owner.timeZone)}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn(cancelled && 'line-through')}>{booking.guestName}</span>
        {cancelled && (
          <span className="text-xs">
            {booking.cancelledBy === 'guest' ? 'Cancelled by guest' : 'Cancelled by you'}
          </span>
        )}
      </span>
      <a
        href={`mailto:${mailtoAddress(booking.guestEmail)}`}
        className="col-start-2 truncate text-muted-foreground hover:underline"
      >
        {booking.guestEmail}
      </a>
      <div className="col-start-3 row-span-2 row-start-1 self-center">
        {!cancelled &&
          upcoming &&
          (readOnly ? (
            <Button type="button" variant="ghost" size="sm" disabled>
              Cancel
            </Button>
          ) : (
            <CancelBooking id={booking.id} />
          ))}
        {/* No emails yet: the owner tells the guest themselves. */}
        {cancelled && upcoming && booking.cancelledBy === 'owner' && (
          <a
            href={cancellationMailto(booking, owner)}
            className="text-xs font-medium text-foreground underline underline-offset-4"
          >
            Email the guest
          </a>
        )}
      </div>
    </li>
  )
}
