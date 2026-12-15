'use client'

import { type FormEvent, startTransition, useActionState, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import type { OwnerProfileInput } from '@/lib/api/types'
import { SLOT_DURATIONS } from '@/lib/profile'
import { Field } from './field'
import { LocationFields } from './location-fields'
import { SlugField } from './slug-field'
import { TimezoneField } from './timezone-field'

export type ProfileFormState =
  | { status: 'idle' }
  | { status: 'saved' }
  | { status: 'error'; message: string; values: OwnerProfileInput }

type Props = {
  /** Onboarding opens the next step; the settings stay on the page. */
  action: (previous: ProfileFormState, formData: FormData) => Promise<ProfileFormState>
  submitLabel: string
  /** The saved profile, or suggestions for a new one. */
  initial: Pick<OwnerProfileInput, 'name' | 'slug'> & Partial<OwnerProfileInput>
  /** The saved slug and zone: the settings warn what changing them affects. */
  saved?: Pick<OwnerProfileInput, 'slug' | 'timezone'>
  timezones: string[]
}

/** The owner's profile, shared by onboarding and the settings. */
export function ProfileForm({ action, submitLabel, initial, saved, timezones }: Props) {
  // Hides "Saved." or the error once the owner edits again.
  const [edited, setEdited] = useState(false)
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(
    (previous, formData) => {
      setEdited(false)
      return action(previous, formData)
    },
    { status: 'idle' },
  )
  const values = state.status === 'error' ? { ...initial, ...state.values } : initial
  const showResult = !edited && !pending

  // Without preventDefault, React resets the form after the action and the selects
  // jump back to their first option.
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
      <Field id="name" label="Your name">
        <Input
          id="name"
          name="name"
          required
          maxLength={80}
          autoComplete="name"
          defaultValue={values.name}
        />
      </Field>

      <SlugField initial={values.slug} saved={saved?.slug} />
      <TimezoneField initial={values.timezone} saved={saved?.timezone} timezones={timezones} />

      <Field id="slotDurationMinutes" label="Length of a booking">
        <NativeSelect
          id="slotDurationMinutes"
          name="slotDurationMinutes"
          defaultValue={values.slotDurationMinutes ?? 30}
        >
          {SLOT_DURATIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} minutes
            </option>
          ))}
        </NativeSelect>
      </Field>

      <LocationFields initialKind={values.locationKind} initialDetails={values.locationDetails} />

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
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
