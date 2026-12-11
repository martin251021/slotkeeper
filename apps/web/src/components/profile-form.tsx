'use client'

import {
  type FormEvent,
  startTransition,
  useActionState,
  useState,
  useSyncExternalStore,
} from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect } from '@/components/ui/native-select'
import type { OwnerProfileInput } from '@/lib/owner'
import { profileChangeWarnings, SLOT_DURATIONS } from '@/lib/profile'

export type ProfileFormState =
  | { status: 'idle' }
  | { status: 'saved' }
  // The submitted values come back so the form can show them again after an error.
  | { status: 'error'; message: string; values: OwnerProfileInput }

type Props = {
  /** Saves the profile: onboarding opens the next step, the settings stay on the page. */
  action: (previous: ProfileFormState, formData: FormData) => Promise<ProfileFormState>
  submitLabel: string
  /**
   * The saved profile, or for a new one suggestions from the Clerk account (name, slug)
   * with the time zone of the browser.
   */
  initial: Pick<OwnerProfileInput, 'name' | 'slug'> &
    Partial<Pick<OwnerProfileInput, 'timezone' | 'slotDurationMinutes'>>
  /**
   * The settings pass the saved slug and zone, so the form warns what a change of them
   * affects. Onboarding does not: nobody has the link yet.
   */
  saved?: Pick<OwnerProfileInput, 'slug' | 'timezone'>
  /** All IANA time zones, listed on the server so both renders use the same list. */
  timezones: string[]
}

const noSubscribe = () => () => {}

/** The browser's time zone, read after hydration (the server does not know it). */
function useBrowserTimezone() {
  return useSyncExternalStore(
    noSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  )
}

/**
 * The list holds canonical names only, but browsers may report an alias (Europe/Kiev,
 * Asia/Calcutta, UTC). Without it in the list the select would fall back to the first zone.
 */
const zoneOptions = (timezones: string[], current: string): string[] => {
  return timezones.includes(current) ? timezones : [...timezones, current].sort()
}

/** The owner's name, booking page address, time zone and booking length. */
export function ProfileForm({ action, submitLabel, initial, saved, timezones }: Props) {
  // Whether the owner changed something since the last submit; hides "Saved." or the error.
  const [edited, setEdited] = useState(false)
  const [state, formAction, pending] = useActionState<ProfileFormState, FormData>(
    (previous, formData) => {
      setEdited(false)
      return action(previous, formData)
    },
    { status: 'idle' },
  )
  const browserTimezone = useBrowserTimezone()

  // The slug and the zone are controlled, so the warnings follow them as the owner types.
  const [slug, setSlug] = useState(initial.slug)
  const [chosenTimezone, setTimezone] = useState(initial.timezone)
  const timezone = chosenTimezone ?? browserTimezone ?? 'Europe/Bratislava'
  const warnings = saved ? profileChangeWarnings(saved, { slug, timezone }) : {}

  // Without JavaScript the page renders again after a submit; these defaults refill it.
  const values = state.status === 'error' ? state.values : undefined

  /**
   * With `action` alone, React resets the form after the action, and the reset puts each
   * select back on its first option: a controlled one is not set again, as its value did not
   * change. A settings form should keep what the owner sees, so the submit runs the action
   * here without the reset. `action` stays for submits before hydration or without JavaScript.
   */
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
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            aria-describedby="slug-hint"
          />
        </div>
        <p id="slug-hint" className="text-xs text-muted-foreground">
          {warnings.slug ? (
            <span className="text-destructive">{warnings.slug}</span>
          ) : (
            'Lowercase letters, digits and hyphens. Guests open this address to book.'
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="timezone">Time zone</Label>
        <NativeSelect
          id="timezone"
          name="timezone"
          value={timezone}
          onChange={(event) => setTimezone(event.target.value)}
          aria-describedby="timezone-hint"
        >
          {zoneOptions(timezones, timezone).map((zone) => (
            <option key={zone} value={zone}>
              {zone.replaceAll('_', ' ')}
            </option>
          ))}
        </NativeSelect>
        <p id="timezone-hint" className="text-xs text-muted-foreground">
          {warnings.timezone ? (
            <span className="text-destructive">{warnings.timezone}</span>
          ) : (
            'Your available hours are in this zone.'
          )}
        </p>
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

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving…' : submitLabel}
        </Button>
        <p aria-live="polite" className="text-sm">
          {state.status === 'saved' && !edited && !pending && (
            <span className="text-muted-foreground">Saved.</span>
          )}
          {state.status === 'error' && !edited && !pending && (
            <span className="text-destructive">{state.message}</span>
          )}
        </p>
      </div>
    </form>
  )
}
