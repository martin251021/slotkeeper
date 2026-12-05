import { formatTimeRange, groupByDay } from '@/lib/bookings'
import type { OwnerBooking } from '@/lib/owner'
import { cn } from '@/lib/utils'

type Props = {
  bookings: OwnerBooking[]
  /** The owner's time zone; days and times are shown in it. */
  timeZone: string
  now: Date
}

/** Bookings under a heading per day: time, guest and their email. */
export function BookingList({ bookings, timeZone, now }: Props) {
  return (
    <div className="flex flex-col gap-5">
      {groupByDay(bookings, timeZone, now).map((day) => (
        <section key={day.key} className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">{day.label}</h2>
          <ul className="flex flex-col divide-y rounded-lg ring-1 ring-foreground/10">
            {day.bookings.map((booking) => (
              <BookingRow key={booking.id} booking={booking} timeZone={timeZone} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function BookingRow({ booking, timeZone }: { booking: OwnerBooking; timeZone: string }) {
  const cancelled = booking.status === 'cancelled'
  return (
    <li
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-0.5',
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
        {formatTimeRange(booking, timeZone)}
      </span>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <span className={cn(cancelled && 'line-through')}>{booking.guestName}</span>
        {cancelled && <span className="text-xs">Cancelled</span>}
      </span>
      <a
        href={`mailto:${booking.guestEmail}`}
        className="col-start-2 truncate text-muted-foreground hover:underline"
      >
        {booking.guestEmail}
      </a>
    </li>
  )
}
