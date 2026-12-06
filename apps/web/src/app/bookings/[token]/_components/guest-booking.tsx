'use client'

import Link from 'next/link'
import { useActionState, useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { GuestBooking as Booking } from '@/lib/api'
import { formatRange } from '@/lib/local-time'
import { cancelGuestBookingAction, type GuestCancelState } from '../actions'

type Props = { token: string; booking: Booking }

/**
 * The booking in the guest's own time zone, which only the browser knows, so this renders
 * on the client only (a skeleton before that). Cancelling asks once more before it happens.
 */
export function GuestBooking({ token, booking }: Props) {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const [confirming, setConfirming] = useState(false)
  const [state, action, pending] = useActionState<GuestCancelState>(
    cancelGuestBookingAction.bind(null, token),
    { status: 'idle' },
  )

  if (!isClient) return <div className="h-48 animate-pulse rounded-xl bg-muted" />

  const { owner } = booking
  const when = formatRange(booking.startsAt, booking.endsAt)
  const cancelled = booking.status === 'cancelled'
  const now = new Date()
  const started = new Date(booking.startsAt) <= now
  const ended = new Date(booking.endsAt) <= now
  const bookAgain = (
    <Link href={`/u/${owner.slug}`} className="font-medium underline underline-offset-4">
      Book another time with {owner.name}
    </Link>
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>{cancelled ? 'Cancelled booking' : `Your booking with ${owner.name}`}</CardTitle>
        <CardDescription className={cancelled ? 'line-through' : undefined}>{when}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4 text-sm">
        {cancelled ? (
          <>
            <p>
              {booking.cancelledBy === 'owner'
                ? `${owner.name} cancelled this booking.`
                : `You cancelled this booking. ${owner.name} can see that in their bookings.`}
            </p>
            {bookAgain}
          </>
        ) : started ? (
          <p className="text-muted-foreground">
            {ended
              ? 'This booking has taken place.'
              : 'This booking has started, so it can no longer be cancelled.'}
          </p>
        ) : confirming ? (
          <form action={action} className="flex flex-col items-start gap-3">
            <p>Cancel this booking? The time becomes free for others.</p>
            <div className="flex gap-2">
              <Button type="submit" variant="destructive" disabled={pending}>
                {pending ? 'Cancelling…' : 'Yes, cancel it'}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={pending}
                onClick={() => setConfirming(false)}
              >
                Keep it
              </Button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-muted-foreground">
              {booking.guestName}, see you then. If your plans change, cancel here so the time is
              free for others.
            </p>
            <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
              Cancel booking
            </Button>
          </>
        )}
        {state.status === 'error' && !pending && (
          <p role="alert" className="text-destructive">
            {state.message}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

function noop() {
  return () => {}
}
