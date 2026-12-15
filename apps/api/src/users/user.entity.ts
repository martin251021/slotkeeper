import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

export const SLOT_DURATIONS = [15, 30, 45, 60] as const
export type SlotDuration = (typeof SLOT_DURATIONS)[number]

export const LOCATION_KINDS = ['video', 'in_person'] as const
export type LocationKind = (typeof LOCATION_KINDS)[number]

/** In days. */
export const BOOKING_HORIZONS = [7, 14, 30, 60, 90] as const
export type BookingHorizon = (typeof BOOKING_HORIZONS)[number]

/** In minutes. */
export const MIN_NOTICES = [30, 60, 120, 240, 720, 1440, 2880] as const
export type MinNotice = (typeof MIN_NOTICES)[number]

@Entity('users')
@Check('users_slug_format', `"slug" ~ '^[a-z0-9-]{3,40}$'`)
@Check('users_slot_duration', `"slot_duration_minutes" IN (15, 30, 45, 60)`)
@Check('users_booking_horizon', `"booking_horizon_days" IN (7, 14, 30, 60, 90)`)
@Check('users_min_notice', `"min_notice_minutes" IN (30, 60, 120, 240, 720, 1440, 2880)`)
@Check(
  'users_location',
  `("location_kind" IS NULL AND "location_details" IS NULL) OR "location_kind" = 'video' OR ("location_kind" = 'in_person' AND "location_details" IS NOT NULL)`,
)
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string

  /** Clerk's `sub`; nullable so that seeded users can exist before anyone signs in as them. */
  @Column({ name: 'auth_provider_id', type: 'text', nullable: true, unique: true })
  authProviderId: string | null

  @Column({ type: 'text', unique: true })
  email: string

  @Column({ type: 'text' })
  name: string

  @Column({ type: 'text', unique: true })
  slug: string

  @Column({ type: 'text', default: 'Europe/Bratislava' })
  timezone: string

  @Column({ name: 'slot_duration_minutes', type: 'int', default: 30 })
  slotDurationMinutes: SlotDuration

  @Column({ name: 'location_kind', type: 'text', nullable: true })
  locationKind: LocationKind | null

  /**
   * Call link or address: required in person, optional for video (the owner then sends one).
   * Private: only in the emails to guests who booked, never on the public booking page.
   */
  @Column({ name: 'location_details', type: 'text', nullable: true })
  locationDetails: string | null

  @Column({ name: 'booking_horizon_days', type: 'int', default: 60 })
  bookingHorizonDays: BookingHorizon

  @Column({ name: 'min_notice_minutes', type: 'int', default: 120 })
  minNoticeMinutes: MinNotice

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date

  /**
   * Set by the first save of the weekly hours; until then the owner is sent back to
   * onboarding. Clearing all hours later (a vacation) does not reset it.
   */
  @Column({ name: 'onboarded_at', type: 'timestamptz', nullable: true })
  onboardedAt: Date | null
}
