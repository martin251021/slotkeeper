import { Check, Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm'

export const SLOT_DURATIONS = [15, 30, 45, 60] as const
export type SlotDuration = (typeof SLOT_DURATIONS)[number]

/** Calendar owner. Signs in through the external auth provider (Clerk). */
@Entity('users')
@Check('users_slug_format', `"slug" ~ '^[a-z0-9-]{3,40}$'`)
@Check('users_slot_duration', `"slot_duration_minutes" IN (15, 30, 45, 60)`)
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
