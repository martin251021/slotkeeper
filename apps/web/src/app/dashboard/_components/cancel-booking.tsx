'use client'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Button } from '@/components/ui/button'
import { cancelBookingAction } from '../actions'

/** "Cancel" asks in a dialog first. The list refreshes once the booking is cancelled. */
export function CancelBooking({ id }: { id: string }) {
  return (
    <ConfirmDialog
      trigger={
        <Button type="button" variant="ghost" size="sm">
          Cancel
        </Button>
      }
      title="Cancel this booking?"
      description="The guest gets an email about it, and the time becomes free for others."
      confirmLabel="Cancel booking"
      pendingLabel="Cancelling…"
      cancelLabel="Keep it"
      onConfirm={() => cancelBookingAction(id)}
    />
  )
}
