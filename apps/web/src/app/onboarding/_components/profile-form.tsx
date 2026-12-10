'use client'

import { useActionState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { OwnerProfileInput } from '@/lib/owner'
import { type ProfileFormState, saveProfile } from '../actions'

const SLOT_DURATIONS = [15, 30, 45, 60] as const

type Props = {
  /**
   * The saved profile when the owner comes back from step 2, otherwise suggestions from the
   * Clerk account (name, slug) with the time zone of the browser.
   */
  initial: Pick<OwnerProfileInput, 'name' | 'slug'> &
    Partial<Pick<OwnerProfileInput, 'timezone' | 'slotDurationMinutes'>>
  /** All IANA time zones, listed on the server so both renders use the same list. */
  timezones: string[]
}

/** The browser's time zone, read after hydration (the server does not know it). */
const noSubscribe = () => () => {}
const useBrowserTimezone = () =>
  useSyncExternalStore(
    noSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  )

/**
 * The list holds canonical names only, but browsers may report an alias (Europe/Kiev,
 * Asia/Calcutta, UTC). Without it in the list the select would fall back to the first zone.
 */
const zoneOptions = (timezones: string[], current: string): string[] => {
  return timezones.includes(current) ? timezones : [...timezones, current].sort()
}

export function ProfileForm({ initial, timezones }: Props) {
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(saveProfile, {
    status: 'idle',
  })
  const browserTimezone = useBrowserTimezone()

  // React resets the form after each submit; these defaults refill it after an error.
  const values = state.status === 'error' ? state.values : undefined
  const timezone = values?.timezone ?? initial.timezone ?? browserTimezone ?? 'Europe/Bratislava'

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="name">Your name</Label>
        <Input
          id="name"
          name="name"
          required
          maxLength={80}
          autoComplete="name"
          defaultValue={values?.name ?? initial.name}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="slug">Booking page address</Label>
        <div className="flex items-center gap-1">
          <span className="text-sm text-muted-foreground">/u/</span>
          <Input
            id="slug"
            name="slug"
            required
            minLength={3}
            maxLength={40}
            pattern="[a-z0-9\-]{3,40}"
            title="3–40 lowercase letters, digits or hyphens"
            autoCapitalize="none"
            spellCheck={false}
            defaultValue={values?.slug ?? initial.slug}
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Lowercase letters, digits and hyphens. Guests open this address to book.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="timezone">Time zone</Label>
        {/* Remounts once the browser's zone is known, so the default can change after hydration. */}
        <NativeSelect key={timezone} id="timezone" name="timezone" defaultValue={timezone}>
          {zoneOptions(timezones, timezone).map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll('_', ' ')}
            </option>
          ))}
        </NativeSelect>
        <p className="text-xs text-muted-foreground">Your available hours are in this zone.</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="slotDurationMinutes">Length of a booking</Label>
        <NativeSelect
          id="slotDurationMinutes"
          name="slotDurationMinutes"
          defaultValue={values?.slotDurationMinutes ?? initial.slotDurationMinutes ?? 30}
        >
          {SLOT_DURATIONS.map((minutes) => (
            <option key={minutes} value={minutes}>
              {minutes} minutes
            </option>
          ))}
        </NativeSelect>
      </div>

      {state.status === 'error' && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Saving…' : 'Continue'}
      </Button>
    </form>
  )
}
