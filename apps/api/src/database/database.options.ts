import type { DataSourceOptions } from 'typeorm'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking } from '../bookings/booking.entity.js'
import { User } from '../users/user.entity.js'
import { InitialSchema1764633600000 } from './migrations/1764633600000-InitialSchema.js'
import { BookingCancellation1796541265311 } from './migrations/1796541265311-BookingCancellation.js'
import { DemoSampleBookings1796554671850 } from './migrations/1796554671850-DemoSampleBookings.js'
import { GuestTimezone1796827144906 } from './migrations/1796827144906-GuestTimezone.js'
import { OnboardedAt1796891373254 } from './migrations/1796891373254-OnboardedAt.js'
import { MeetingLocation1797064664112 } from './migrations/1797064664112-MeetingLocation.js'
import { BookingRules1797153343713 } from './migrations/1797153343713-BookingRules.js'

export const entities = [User, AvailabilityRule, Booking]

// Listed explicitly instead of globbed: works the same from src (tests) and dist (runtime).
export const migrations = [
  InitialSchema1764633600000,
  BookingCancellation1796541265311,
  DemoSampleBookings1796554671850,
  GuestTimezone1796827144906,
  OnboardedAt1796891373254,
  MeetingLocation1797064664112,
  BookingRules1797153343713,
]

export interface DatabaseEnv {
  databaseUrl: string
  ssl: boolean
}

/** Shared by the Nest app, the TypeORM CLI, the seed script and the tests. */
export const buildDataSourceOptions = ({ databaseUrl, ssl }: DatabaseEnv): DataSourceOptions => {
  return {
    type: 'postgres',
    url: databaseUrl,
    ssl: ssl ? { rejectUnauthorized: true } : false,
    entities,
    migrations,
    // Schema changes only ever happen through reviewed migrations —
    // including extensions, which TypeORM would otherwise install on connect.
    synchronize: false,
    installExtensions: false,
    // UUID defaults use the built-in gen_random_uuid() (Postgres 13+), so the
    // migration generator compares against what the migrations actually create.
    uuidExtension: 'pgcrypto',
  }
}
