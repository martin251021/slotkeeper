import type { components } from './schema'

type Schemas = components['schemas']

export type PublicProfile = Schemas['PublicProfileDto']
export type Slot = Schemas['SlotDto']
export type BookingCreated = Schemas['BookingCreatedDto']
export type GuestBooking = Schemas['GuestBookingDto']

export type OwnerProfile = Schemas['OwnerProfileDto']
export type OwnerProfileInput = Schemas['SaveOwnerProfileDto']
export type BookingRules = Schemas['BookingRulesDto']
export type AvailabilityWindow = Schemas['AvailabilityWindowDto']
export type OwnerBooking = Schemas['OwnerBookingDto']

export type DemoBooking = Schemas['DemoBookingDto']
