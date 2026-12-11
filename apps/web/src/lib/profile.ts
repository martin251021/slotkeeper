/**
 * The owner's profile form, shared by onboarding (`/onboarding`) and the settings
 * (`/dashboard/settings`). Pure helpers only, so both the Server Actions and the form use them.
 */
import type { components } from './api-schema'

type ProfileInput = components['schemas']['SaveOwnerProfileDto']

export const SLOT_DURATIONS = [15, 30, 45, 60] as const

/** The slug as the API expects it: what the owner typed, trimmed and in lowercase. */
export const normalizeSlug = (slug: string): string => slug.trim().toLowerCase()

/** The submitted profile form as the API's input; the API validates it again. */
export const profileFromForm = (formData: FormData): ProfileInput => ({
  name: String(formData.get('name') ?? ''),
  slug: normalizeSlug(String(formData.get('slug') ?? '')),
  timezone: String(formData.get('timezone') ?? ''),
  slotDurationMinutes: Number(
    formData.get('slotDurationMinutes'),
  ) as ProfileInput['slotDurationMinutes'],
})

type Changeable = Pick<ProfileInput, 'slug' | 'timezone'>

/**
 * What changing a saved profile affects, shown under the field before the owner saves:
 * a new slug breaks the links already shared, a new zone moves the weekly hours.
 */
export const profileChangeWarnings = (
  saved: Changeable,
  current: Changeable,
): { slug?: string; timezone?: string } => {
  const slug = normalizeSlug(current.slug)
  return {
    slug:
      slug !== saved.slug
        ? `Links to /u/${saved.slug} will stop working. Share the new link with your guests.`
        : undefined,
    timezone:
      current.timezone !== saved.timezone
        ? 'Your hours keep their clock times, so they move to the new zone. Existing bookings keep their time.'
        : undefined,
  }
}
