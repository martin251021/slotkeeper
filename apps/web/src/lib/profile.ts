import type { OwnerProfileInput as ProfileInput } from './api/types'

export const SLOT_DURATIONS = [15, 30, 45, 60] as const

export type LocationKind = NonNullable<ProfileInput['locationKind']>

export const LOCATION_LABELS: Record<LocationKind, string> = {
  video: 'Video call',
  in_person: 'In person',
}

const isLocationKind = (value: unknown): value is LocationKind =>
  typeof value === 'string' && Object.hasOwn(LOCATION_LABELS, value)

export const normalizeSlug = (slug: string): string => slug.trim().toLowerCase()

/**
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

export const slugChangeWarning = (saved: string, current: string): string | undefined =>
  normalizeSlug(current) !== saved
    ? `Links to /u/${saved} will stop working. Share the new link with your guests.`
    : undefined

export const timezoneChangeWarning = (saved: string, current: string): string | undefined =>
  current !== saved
    ? 'Your hours keep their clock times, so they move to the new zone. Existing bookings keep their time.'
    : undefined
