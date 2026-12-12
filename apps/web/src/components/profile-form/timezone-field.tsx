import { useState, useSyncExternalStore } from 'react'
import { NativeSelect } from '@/components/ui/native-select'
import { timezoneChangeWarning } from '@/lib/profile'
import { Field } from './field'

type Props = {
  /** Without one, the browser's zone is chosen. */
  initial?: string
  /** The saved zone, in the settings. */
  saved?: string
  /** All IANA zones, listed on the server so that both renders match. */
  timezones: string[]
}

const noSubscribe = () => () => {}

/** Known only after hydration: the server does not know the browser's zone. */
function useBrowserTimezone() {
  return useSyncExternalStore(
    noSubscribe,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => null,
  )
}

/** Browsers may report an alias (Europe/Kiev, UTC) that the canonical list lacks. */
const zoneOptions = (timezones: string[], current: string): string[] =>
  timezones.includes(current) ? timezones : [...timezones, current].sort()

export function TimezoneField({ initial, saved, timezones }: Props) {
  const browserTimezone = useBrowserTimezone()
  const [chosen, setChosen] = useState(initial)
  const timezone = chosen ?? browserTimezone ?? 'Europe/Bratislava'

  return (
    <Field
      id="timezone"
      label="Time zone"
      hint="Your available hours are in this zone."
      warning={saved === undefined ? undefined : timezoneChangeWarning(saved, timezone)}
    >
      <NativeSelect
        id="timezone"
        name="timezone"
        value={timezone}
        onChange={(event) => setChosen(event.target.value)}
        aria-describedby="timezone-hint"
      >
        {zoneOptions(timezones, timezone).map((zone) => (
          <option key={zone} value={zone}>
            {zone.replaceAll('_', ' ')}
          </option>
        ))}
      </NativeSelect>
    </Field>
  )
}
