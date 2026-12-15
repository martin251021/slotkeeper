/**
 * Names for the API's request and response bodies, from the generated schema. Types only,
 * so Client Components may import them too (unlike the rest of `lib/api/`).
 */
import type { components } from './schema'

type Schemas = components['schemas']

// The guest's booking page and booking link
export type PublicProfile = Schemas['PublicProfileDto']
export type Slot = Schemas['SlotDto']
export type BookingCreated = Schemas['BookingCreatedDto']
export type GuestBooking = Schemas['GuestBookingDto']

// The owner area
export type OwnerProfile = Schemas['OwnerProfileDto']
export type OwnerProfileInput = Schemas['SaveOwnerProfileDto']
export type BookingRules = Schemas['BookingRulesDto']
export type AvailabilityWindow = Schemas['AvailabilityWindowDto']
export type OwnerBooking = Schemas['OwnerBookingDto']

/** A demo booking: a sample in full, or a visitor's with `guestName` and `guestEmail` null. */
export type DemoBooking = Schemas['DemoBookingDto']
