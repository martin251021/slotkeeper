import { ApiProperty } from '@nestjs/swagger'
import {
  BOOKING_STATUSES,
  type Booking,
  type BookingStatus,
  CANCELLED_BY,
  type CancelledBy,
} from '../../bookings/booking.entity.js'
import type { TimeRange } from '../../slots/slot-calculator.js'
import {
  BOOKING_HORIZONS,
  type BookingHorizon,
  LOCATION_KINDS,
  type LocationKind,
  SLOT_DURATIONS,
  type SlotDuration,
  type User,
} from '../../users/user.entity.js'

export class PublicProfileDto {
  @ApiProperty({ example: 'Demo Owner' })
  name: string

  @ApiProperty({ example: 'demo' })
  slug: string

  @ApiProperty({ example: 'Europe/Bratislava', description: "Owner's IANA time zone." })
  timezone: string

  @ApiProperty({ enum: SLOT_DURATIONS, example: 30 })
  slotDurationMinutes: SlotDuration

  @ApiProperty({
    enum: LOCATION_KINDS,
    nullable: true,
    description: 'Video call or in person, null when not set. The link or address is not public.',
  })
  locationKind: LocationKind | null

  @ApiProperty({
    enum: BOOKING_HORIZONS,
    example: 60,
    description: 'How far ahead guests can book, in days.',
  })
  bookingHorizonDays: BookingHorizon

  static from(user: User): PublicProfileDto {
    return {
      name: user.name,
      slug: user.slug,
      timezone: user.timezone,
      slotDurationMinutes: user.slotDurationMinutes,
      locationKind: user.locationKind,
      bookingHorizonDays: user.bookingHorizonDays,
    }
  }
}

export class SlotDto {
  @ApiProperty({ format: 'date-time', example: '2026-01-05T08:00:00.000Z' })
  startsAt: string

  @ApiProperty({ format: 'date-time', example: '2026-01-05T08:30:00.000Z' })
  endsAt: string

  static from(slot: TimeRange): SlotDto {
    return { startsAt: slot.startsAt.toISOString(), endsAt: slot.endsAt.toISOString() }
  }
}

export class BookingCreatedDto extends SlotDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ format: 'uuid', description: 'Secret that lets the guest cancel the booking.' })
  cancelToken: string

  @ApiProperty({
    description:
      'Whether the guest was sent a confirmation with the cancel link. False on the demo ' +
      'calendar, without email configured, and when sending failed.',
  })
  confirmationEmailed: boolean

  static fromBooking(booking: Booking, confirmationEmailed: boolean): BookingCreatedDto {
    return {
      id: booking.id,
      cancelToken: booking.cancelToken,
      confirmationEmailed,
      ...SlotDto.from(booking),
    }
  }
}

/** A booking as the guest sees it through their cancel link. */
export class GuestBookingDto extends SlotDto {
  @ApiProperty({ example: 'Jana Nováková' })
  guestName: string

  @ApiProperty({ enum: BOOKING_STATUSES })
  status: BookingStatus

  @ApiProperty({
    enum: CANCELLED_BY,
    nullable: true,
    description: 'Who cancelled the booking; null while it is confirmed.',
  })
  cancelledBy: CancelledBy | null

  @ApiProperty({ type: PublicProfileDto, description: 'The owner the booking is with.' })
  owner: PublicProfileDto

  static from(booking: Booking): GuestBookingDto {
    return {
      ...SlotDto.from(booking),
      guestName: booking.guestName,
      status: booking.status,
      cancelledBy: booking.cancelledBy,
      owner: PublicProfileDto.from(booking.user),
    }
  }
}
