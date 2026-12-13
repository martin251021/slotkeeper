import { ApiProperty } from '@nestjs/swagger'
import { IsIn } from 'class-validator'
import {
  BOOKING_HORIZONS,
  type BookingHorizon,
  MIN_NOTICES,
  type MinNotice,
  type User,
} from '../../users/user.entity.js'

/** When guests can book: from the minimum notice after now up to the horizon. */
export class BookingRulesDto {
  @ApiProperty({
    enum: BOOKING_HORIZONS,
    example: 60,
    description: 'How far ahead guests can book, in days.',
  })
  @IsIn(BOOKING_HORIZONS)
  bookingHorizonDays: BookingHorizon

  @ApiProperty({
    enum: MIN_NOTICES,
    example: 120,
    description: 'How long before its start a meeting can still be booked, in minutes.',
  })
  @IsIn(MIN_NOTICES)
  minNoticeMinutes: MinNotice

  static from(user: User): BookingRulesDto {
    return { bookingHorizonDays: user.bookingHorizonDays, minNoticeMinutes: user.minNoticeMinutes }
  }
}
