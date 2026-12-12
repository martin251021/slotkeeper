/**
 * The owner's profile form, shared by onboarding (`/onboarding`) and the settings
 * (`/dashboard/settings`). Pure helpers only, so both the Server Actions and the form use them.
 */
import type { components } from './api-schema'

type ProfileInput = components['schemas']['SaveOwnerProfileDto']

export const SLOT_DURATIONS = [15, 30, 45, 60] as const

export type LocationKind = NonNullable<ProfileInput['locationKind']>

/** How each meeting location is named, in the form and on the public booking page. */
export const LOCATION_LABELS: Record<LocationKind, string> = {
  video: 'Video call',
  in_person: 'In person',
}

const isLocationKind = (value: unknown): value is LocationKind =>
  typeof value === 'string' && Object.hasOwn(LOCATION_LABELS, value)

/** The slug as the API expects it: what the owner typed, trimmed and in lowercase. */
export const normalizeSlug = (slug: string): string => slug.trim().toLowerCase()

/**
 * The submitted profile form as the API's input; the API validates it again.
 * "No location" (an empty kind) sends no details, whatever is left in the field, and an empty
 * field sends none either (a video call without a link).
 */
export const profileFromForm = (formData: FormData): ProfileInput => {
  const kind = formData.get('locationKind')
  const locationKind = isLocationKind(kind) ? kind : null
  return {
    name: String(formData.get('name') ?? ''),
    slug: normalizeSlug(String(formData.get('slug') ?? '')),
    timezone: String(formData.get('timezone') ?? ''),
    slotDurationMinutes: Number(
      formData.get('slotDurationMinutes'),
    ) as ProfileInput['slotDurationMinutes'],
    locationKind,
    locationDetails: (locationKind && String(formData.get('locationDetails') ?? '').trim()) || null,
  }
}

/** Shown under the slug field in the settings: a new slug breaks the links already shared. */
export const slugChangeWarning = (saved: string, current: string): string | undefined =>
  normalizeSlug(current) !== saved
    ? `Links to /u/${saved} will stop working. Share the new link with your guests.`
    : undefined

/** Shown under the zone field in the settings: a new zone moves the weekly hours. */
export const timezoneChangeWarning = (saved: string, current: string): string | undefined =>
  current !== saved
    ? 'Your hours keep their clock times, so they move to the new zone. Existing bookings keep their time.'
    : undefined
