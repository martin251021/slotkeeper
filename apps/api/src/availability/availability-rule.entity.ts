import {
  Check,
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  Unique,
} from 'typeorm';
import { User } from '../users/user.entity.js';

/**
 * Weekly recurring availability, in the owner's LOCAL time (users.timezone).
 * Stored as wall-clock time so that "Mon 9:00–17:00" stays correct across DST changes.
 */
@Entity('availability_rules')
@Check('availability_rules_weekday', `"weekday" BETWEEN 1 AND 7`)
@Check('availability_rules_time_order', `"start_time" < "end_time"`)
@Unique('availability_rules_user_weekday_start', ['userId', 'weekday', 'startTime'])
export class AvailabilityRule {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'availability_rules_user_id_fkey' })
  user: Relation<User>;

  /** ISO weekday: 1 = Monday … 7 = Sunday (matches Luxon's DateTime#weekday). */
  @Column({ type: 'smallint' })
  weekday: number;

  /** "HH:MM:SS" — Postgres `time` comes back as a string. */
  @Column({ name: 'start_time', type: 'time' })
  startTime: string;

  @Column({ name: 'end_time', type: 'time' })
  endTime: string;
}
