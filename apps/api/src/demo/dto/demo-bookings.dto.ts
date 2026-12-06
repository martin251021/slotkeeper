import { ApiProperty, OmitType } from '@nestjs/swagger'
import type { Booking } from '../../bookings/booking.entity.js'
import { OwnerBookingDto } from '../../owner/dto/owner-bookings.dto.js'

/**
 * A booking on the public demo dashboard. Sample bookings come in full. Visitors'
 * bookings, made on the demo page with real names and emails, come anonymized: only
 * the time and status, with the guest's name and email null.
 */
export class DemoBookingDto extends OmitType(OwnerBookingDto, ['guestName', 'guestEmail']) {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Emma Johnson',
    description: "The sample guest's name; null for a visitor's booking.",
  })
  guestName: string | null

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'emma@example.com',
    description: "The sample guest's email; null for a visitor's booking.",
  })
  guestEmail: string | null

  static from(booking: Booking): DemoBookingDto {
    const full = OwnerBookingDto.from(booking)
    if (booking.isSample) return full
    return { ...full, guestName: null, guestEmail: null }
  }
}

export class DemoBookingsDto {
  @ApiProperty({ type: [DemoBookingDto] })
  bookings: DemoBookingDto[]
}
