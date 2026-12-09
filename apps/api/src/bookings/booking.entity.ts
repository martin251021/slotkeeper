import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Exclusion,
  Generated,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm'
import { User } from '../users/user.entity.js'

export const BOOKING_STATUSES = ['confirmed', 'cancelled'] as const
export type BookingStatus = (typeof BOOKING_STATUSES)[number]

export const CANCELLED_BY = ['owner', 'guest'] as const
export type CancelledBy = (typeof CANCELLED_BY)[number]

/**
 * A concrete booked time range, stored as absolute instants (timestamptz / UTC).
 *
 * `bookings_no_overlap` makes double booking impossible at the database level:
 * two CONFIRMED bookings of the same user can never have overlapping ranges,
 * no matter how many requests race each other. Violations raise SQLSTATE 23P01.
 * The ranges are half-open ('[)'), so 9:00–9:30 and 9:30–10:00 do not overlap.
 *
 * The migration is the source of truth for this constraint; the decorator keeps
 * TypeORM's metadata in sync with it.
 */
@Entity('bookings')
@Check('bookings_time_order', `"starts_at" < "ends_at"`)
@Check('bookings_status', `"status" IN ('confirmed', 'cancelled')`)
@Check('bookings_cancelled_by', `"cancelled_by" IN ('owner', 'guest')`)
@Check(
  'bookings_cancellation',
  `("status" = 'cancelled') = ("cancelled_at" IS NOT NULL AND "cancelled_by" IS NOT NULL)`,
)
@Exclusion(
  'bookings_no_overlap',
  `USING gist ("user_id" WITH =, tstzrange("starts_at", "ends_at", '[)') WITH &&) WHERE ("status" = 'confirmed')`,
)
export class Booking {
  @PrimaryGeneratedColumn('uuid')
  id: string

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'bookings_user_id_fkey' })
  user: Relation<User>

  @Column({ name: 'guest_name', type: 'text' })
  guestName: string

  @Column({ name: 'guest_email', type: 'text' })
  guestEmail: string

  /**
   * The guest's IANA time zone, from their browser when they booked; emails to the guest
   * show times in it. Null for bookings made before it was recorded, and when the browser
   * did not send it: the owner's time zone is used then.
   */
  @Column({ name: 'guest_timezone', type: 'text', nullable: true })
  guestTimezone: string | null

  @Column({ name: 'starts_at', type: 'timestamptz' })
  startsAt: Date

  @Column({ name: 'ends_at', type: 'timestamptz' })
  endsAt: Date

  @Column({ type: 'text', default: 'confirmed' })
  status: BookingStatus

  /** When and by whom the booking was cancelled; both set exactly when status is cancelled. */
  @Column({ name: 'cancelled_at', type: 'timestamptz', nullable: true })
  cancelledAt: Date | null

  @Column({ name: 'cancelled_by', type: 'text', nullable: true })
  cancelledBy: CancelledBy | null

  /**
   * Made-up booking from the demo seed. Only these are shown on the public demo
   * dashboard; real visitors' bookings on the demo page never are. Only the seed sets it.
   */
  @Column({ name: 'is_sample', type: 'boolean', default: false })
  isSample: boolean

  /** Secret sent to the guest so they can cancel without an account. */
  @Column({ name: 'cancel_token', type: 'uuid', unique: true })
  @Generated('uuid') // DEFAULT gen_random_uuid()
  cancelToken: string

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date
}
