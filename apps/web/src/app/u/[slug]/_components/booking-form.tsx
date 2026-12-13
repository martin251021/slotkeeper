'use client'

import Link from 'next/link'
import { useActionState, useEffectEvent, useLayoutEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Slot } from '@/lib/api'
import { formatRange } from '@/lib/local-time'
import { type BookingState, bookSlot } from '../actions'

type Props = { slug: string; slot: Slot; onBack: () => void }

export function BookingForm({ slug, slot, onBack }: Props) {
  const [state, formAction, pending] = useActionState<BookingState, FormData>(
    bookSlot.bind(null, slug),
    { status: 'idle' },
  )
  const booked = state.status === 'booked'

  // With Cache Components, Next hides a page on navigation instead of unmounting it, and
  // restores its state on return. After a booking, go back to the slot list as soon as the
  // page is hidden, so a guest who returns (e.g. after cancelling) does not see a stale
  // confirmation. The cleanup runs when the page is hidden or the form unmounts.
  const startOver = useEffectEvent(onBack)
  useLayoutEffect(() => {
    if (!booked) return
    return () => startOver()
  }, [booked])

  if (booked) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>You are booked</CardTitle>
          <CardDescription>
            {formatRange(state.booking.startsAt, state.booking.endsAt)}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-start gap-4">
          <p className="text-sm text-muted-foreground">
            Need to cancel?{' '}
            <Link
              href={`/bookings/${state.booking.cancelToken}`}
              className="font-medium text-foreground underline underline-offset-4"
            >
              Manage your booking
            </Link>
            .{' '}
            {state.booking.confirmationEmailed
              ? 'We have also emailed you this link.'
              : 'Bookmark that page: no email was sent, and it is the only way to cancel.'}
          </p>
          <Button variant="outline" onClick={onBack}>
            Book another time
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (state.status === 'taken') {
    return (
      <Card>
        <CardHeader>
          <CardTitle>This time was just taken</CardTitle>
          <CardDescription>
            Someone booked it a moment ago. Please pick another time.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={onBack}>Choose another time</Button>
        </CardContent>
      </Card>
    )
  }

  // React resets the form after each submit; these defaults refill it after an error.
  const previous = state.status === 'error' ? state.values : undefined

  return (
    <div className="flex flex-col gap-4">
      {/* The same back link as on the dashboard pages, as a button: it only closes the form. */}
      <button
        type="button"
        onClick={onBack}
        disabled={pending}
        className="self-start text-sm text-muted-foreground hover:underline disabled:opacity-50"
      >
        ← All times
      </button>
      <Card>
        <CardHeader>
          <CardTitle>Your details</CardTitle>
          <CardDescription>{formatRange(slot.startsAt, slot.endsAt)}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="flex flex-col gap-4">
            <input type="hidden" name="startsAt" value={slot.startsAt} />
            {/* Rendered on the client only (see SlotPicker), so this is the guest's own zone. */}
            <input
              type="hidden"
              name="guestTimezone"
              value={Intl.DateTimeFormat().resolvedOptions().timeZone}
            />
            <div className="flex flex-col gap-2">
              <Label htmlFor="guestName">Name</Label>
              <Input
                id="guestName"
                name="guestName"
                required
                maxLength={100}
                autoComplete="name"
                defaultValue={previous?.guestName}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="guestEmail">Email</Label>
              <Input
                id="guestEmail"
                name="guestEmail"
                type="email"
                required
                maxLength={254}
                autoComplete="email"
                defaultValue={previous?.guestEmail}
              />
            </div>
            {state.status === 'error' && (
              <p role="alert" className="text-sm text-destructive">
                {state.message}
              </p>
            )}
            <Button type="submit" disabled={pending} className="self-start">
              {pending ? 'Booking…' : 'Book'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
