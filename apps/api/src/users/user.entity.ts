import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

export const SLOT_DURATIONS = [15, 30, 45, 60] as const
export type SlotDuration = (typeof SLOT_DURATIONS)[number]

/** Where the owner meets guests. Phone is left out: guests do not leave a phone number. */
export const LOCATION_KINDS = ['video', 'in_person'] as const
export type LocationKind = (typeof LOCATION_KINDS)[number]

/** Calendar owner. Signs in through the external auth provider (Clerk). */
@Entity('users')
@Check('users_slug_format', `"slug" ~ '^[a-z0-9-]{3,40}$'`)
@Check('users_slot_duration', `"slot_duration_minutes" IN (15, 30, 45, 60)`)
@Check(
  'users_location',
  `("location_kind" IS NULL AND "location_details" IS NULL) OR "location_kind" = 'video' OR ("location_kind" = 'in_person' AND "location_details" IS NOT NULL)`,
)
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  /**
   * Subject ("sub") of the auth provider's JWT. Nullable so that seeded users
   * can exist before anyone signs in as them.
   */
  @Column({ name: 'auth_provider_id', type: 'text', nullable: true, unique: true })
  authProviderId: string | null

  @Column({ type: 'text', unique: true })
  email: string

  @Column({ type: 'text' })
  name: string

  /** Public booking page lives at /u/:slug */
  @Column({ type: 'text', unique: true })
  slug: string

  /** IANA time zone name, e.g. Europe/Bratislava. Availability rules are local to it. */
  @Column({ type: 'text', default: 'Europe/Bratislava' })
  timezone: string

  @Column({ name: 'slot_duration_minutes', type: 'int', default: 30 })
  slotDurationMinutes: SlotDuration

  /** Video call or in person; null when the owner has not set a location. */
  @Column({ name: 'location_kind', type: 'text', nullable: true })
  locationKind: LocationKind | null

  /**
   * The video call link or the address: required in person, optional for a video call
   * (without a link the owner sends one to each guest). Private: it goes only to the guests who booked
   * (in their emails), never to the public booking page.
   */
  @Column({ name: 'location_details', type: 'text', nullable: true })
  locationDetails: string | null

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  /**
   * When onboarding was finished: set by the first save of the weekly hours. Until then the
   * owner has a profile but is sent back to onboarding. Clearing all hours later (a vacation)
   * does not reset it.
   */
  @Column({ name: 'onboarded_at', type: 'timestamptz', nullable: true })
  onboardedAt: Date | null
}
