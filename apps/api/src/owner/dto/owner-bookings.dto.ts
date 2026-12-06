import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger'
import { IsIn, IsOptional } from 'class-validator'
import {
  BOOKING_STATUSES,
  type Booking,
  type BookingStatus,
  CANCELLED_BY,
  type CancelledBy,
} from '../../bookings/booking.entity.js'

export const BOOKING_SCOPES = ['upcoming', 'past'] as const
export type BookingScope = (typeof BOOKING_SCOPES)[number]

export class OwnerBookingsQueryDto {
  @ApiPropertyOptional({
    enum: BOOKING_SCOPES,
    default: 'upcoming',
    description:
      'upcoming: not ended yet, soonest first. past: already ended, latest first, at most 50.',
  })
  @IsOptional()
  @IsIn(BOOKING_SCOPES)
  scope: BookingScope = 'upcoming'
}

/** A booking as its owner sees it. The guest's cancel token is not part of it. */
export class OwnerBookingDto {
  @ApiProperty({ format: 'uuid' })
  id: string

  @ApiProperty({ example: 'Jana Nováková' })
  guestName: string

  @ApiProperty({ example: 'jana@example.com' })
  guestEmail: string

  @ApiProperty({ format: 'date-time', example: '2026-01-05T08:00:00.000Z' })
  startsAt: string

  @ApiProperty({ format: 'date-time', example: '2026-01-05T08:30:00.000Z' })
  endsAt: string

  @ApiProperty({ enum: BOOKING_STATUSES })
  status: BookingStatus

  @ApiProperty({
    enum: CANCELLED_BY,
    nullable: true,
    description: 'Who cancelled the booking; null while it is confirmed.',
  })
  cancelledBy: CancelledBy | null

  static from(booking: Booking): OwnerBookingDto {
    return {
      id: booking.id,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      startsAt: booking.startsAt.toISOString(),
      endsAt: booking.endsAt.toISOString(),
      status: booking.status,
      cancelledBy: booking.cancelledBy,
    }
  }
}

/** An object rather than a bare list, so that paging or filters can be added later. */
export class OwnerBookingsDto {
  @ApiProperty({ type: [OwnerBookingDto] })
  bookings: OwnerBookingDto[]
}
