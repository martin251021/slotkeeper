import { type ComponentProps, useState } from 'react'
import { Input } from '@/components/ui/input'
import { NativeSelect } from '@/components/ui/native-select'
import { LOCATION_LABELS, type LocationKind } from '@/lib/profile'
import { Field } from './field'

type Props = {
  initialKind?: LocationKind | null
  initialDetails?: string | null
}

const DETAILS: Record<
  LocationKind,
  { label: string; hint: string; input: ComponentProps<typeof Input> }
> = {
  video: {
    label: 'Video call link (optional)',
    hint: 'Your booking page says "Video call". The link goes only to guests who book, in their confirmation. Leave it empty if you send each guest a link yourself.',
    input: {
      type: 'url',
      pattern: 'https://.+',
      title: 'A link starting with https://',
      placeholder: 'https://meet.google.com/abc-defg-hij',
      autoComplete: 'off',
    },
  },
  in_person: {
    label: 'Address',
    hint: 'Your booking page says "In person". The address goes only to guests who book, in their confirmation.',
    input: {
      required: true,
      placeholder: 'Main Street 1, Prague',
      autoComplete: 'street-address',
    },
  },
}

/** How the owner meets guests, and the call link or the address. */
export function LocationFields({ initialKind, initialDetails }: Props) {
  const [kind, setKind] = useState<LocationKind | ''>(initialKind ?? '')
  const details = kind ? DETAILS[kind] : undefined

  return (
    <>
      <Field
        id="locationKind"
        label="Where you meet"
        hint={details ? undefined : 'Tell guests how you meet: by video call or in person.'}
      >
        <NativeSelect
          id="locationKind"
          name="locationKind"
          value={kind}
          onChange={(event) => setKind(event.target.value as LocationKind | '')}
          aria-describedby={details ? undefined : 'locationKind-hint'}
        >
          <option value="">Not set</option>
          {Object.entries(LOCATION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </NativeSelect>
      </Field>

      {kind && details && (
        <Field id="locationDetails" label={details.label} hint={details.hint}>
          <Input
            // A fresh field per kind: a link is not kept as an address, or the other way round.
            key={kind}
            id="locationDetails"
            name="locationDetails"
            maxLength={300}
            defaultValue={kind === initialKind ? (initialDetails ?? '') : ''}
            aria-describedby="locationDetails-hint"
            {...details.input}
          />
        </Field>
      )}
    </>
  )
}
