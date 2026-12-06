'use client'

import { useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { type CancelState, cancelBookingAction } from '../actions'

/** "Cancel", then "Cancel booking? Yes / No". The list refreshes once it is cancelled. */
export function CancelBooking({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false)
  const [state, action, pending] = useActionState<CancelState>(cancelBookingAction.bind(null, id), {
    status: 'idle',
  })

  if (!confirming) {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        Cancel
      </Button>
    )
  }

  return (
    <form action={action} className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1">
        <span className="text-xs text-muted-foreground">Cancel booking?</span>
        <Button type="submit" variant="destructive" size="sm" disabled={pending}>
          {pending ? 'Cancelling…' : 'Yes'}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => setConfirming(false)}
        >
          No
        </Button>
      </div>
      {state.status === 'error' && !pending && (
        <p role="alert" className="text-xs text-destructive">
          {state.message}
        </p>
      )}
    </form>
  )
}
