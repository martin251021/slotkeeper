import { useState } from 'react'
import { Input } from '@/components/ui/input'
import { slugChangeWarning } from '@/lib/profile'
import { Field } from './field'

type Props = {
  initial: string
  /** The saved slug, in the settings. */
  saved?: string
}

export function SlugField({ initial, saved }: Props) {
  const [slug, setSlug] = useState(initial)

  return (
    <Field
      id="slug"
      label="Booking page address"
      hint="Lowercase letters, digits and hyphens. Guests open this address to book."
      warning={saved === undefined ? undefined : slugChangeWarning(saved, slug)}
    >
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
    </Field>
  )
}
