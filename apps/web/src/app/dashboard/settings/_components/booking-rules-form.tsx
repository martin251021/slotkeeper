'use client'

import { type FormEvent, startTransition, useActionState, useState } from 'react'
import { Field } from '@/components/profile-form/field'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/native-select'
import type { BookingRules } from '@/lib/api/types'
import { HORIZON_LABELS, NOTICE_LABELS } from '@/lib/booking-rules'

export type BookingRulesFormState =
  | { status: 'idle' }
  | { status: 'saved' }
  | { status: 'error'; message: string }

type Props = {
  action: (previous: BookingRulesFormState, formData: FormData) => Promise<BookingRulesFormState>
  initial: BookingRules
}

/** How far ahead and how soon guests can book. */
export function BookingRulesForm({ action, initial }: Props) {
  // Hides "Saved." or the error once the owner edits again.
  const [edited, setEdited] = useState(false)
  const [state, formAction, pending] = useActionState<BookingRulesFormState, FormData>(
    (previous, formData) => {
      setEdited(false)
      return action(previous, formData)
    },
    { status: 'idle' },
  )
  const showResult = !edited && !pending

  // As in ProfileForm: without preventDefault, React resets the selects after the action.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    startTransition(() => formAction(formData))
  }

  return (
    <form
      action={formAction}
      onSubmit={submit}
      onChange={() => setEdited(true)}
      className="flex flex-col gap-4"
    >
      <Field
        id="bookingHorizonDays"
        label="How far ahead guests can book"
        hint="Counted from the current time."
      >
        <NativeSelect
          id="bookingHorizonDays"
          name="bookingHorizonDays"
          aria-describedby="bookingHorizonDays-hint"
          defaultValue={initial.bookingHorizonDays}
        >
          {Object.entries(HORIZON_LABELS).map(([days, label]) => (
            <option key={days} value={days}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <Field
        id="minNoticeMinutes"
        label="Minimum notice"
        hint="How long before a meeting starts it can still be booked."
      >
        <NativeSelect
          id="minNoticeMinutes"
          name="minNoticeMinutes"
          aria-describedby="minNoticeMinutes-hint"
          defaultValue={initial.minNoticeMinutes}
        >
          {Object.entries(NOTICE_LABELS).map(([minutes, label]) => (
            <option key={minutes} value={minutes}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save'}
        </Button>
        <p aria-live="polite" className="text-sm">
          {showResult && state.status === 'saved' && (
            <span className="text-muted-foreground">Saved.</span>
          )}
          {showResult && state.status === 'error' && (
            <span className="text-destructive">{state.message}</span>
          )}
        </p>
      </div>
    </form>
  )
}
