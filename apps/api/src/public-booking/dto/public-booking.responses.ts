import { ApiProperty } from '@nestjs/swagger'
import type { Booking } from '../../bookings/booking.entity.js'
import type { TimeRange } from '../../slots/slot-calculator.js'
import { SLOT_DURATIONS, type SlotDuration, type User } from '../../users/user.entity.js'

export class PublicProfileDto {
  @ApiProperty({ example: 'Demo Owner' })
  name: string

  @ApiProperty({ example: 'demo' })
  slug: string

  @ApiProperty({ example: 'Europe/Bratislava', description: "Owner's IANA time zone." })
  timezone: string

  @ApiProperty({ enum: SLOT_DURATIONS, example: 30 })
  slotDurationMinutes: SlotDuration

  static from(user: User): PublicProfileDto {
    return {
      name: user.name,
      slug: user.slug,
      timezone: user.timezone,
      slotDurationMinutes: user.slotDurationMinutes,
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

  static fromBooking(booking: Booking): BookingCreatedDto {
    return { id: booking.id, cancelToken: booking.cancelToken, ...SlotDto.from(booking) }
  }
}
