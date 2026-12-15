import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import { ApiConflictResponse, ApiNotFoundResponse, ApiOkResponse } from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { BookingCancellationService } from '../bookings/booking-cancellation.service.js'
import { GuestRoute } from '../common/internal-api/guest-route.decorator.js'
import { GuestBookingDto } from './dto/public-booking.responses.js'

/** A malformed token is just an unknown one. */
const TOKEN = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Booking not found'),
})

@GuestRoute('public')
@ApiNotFoundResponse({ description: 'No booking with this token.' })
@Controller('public/bookings/:token')
export class GuestBookingController {
  constructor(private readonly cancellation: BookingCancellationService) {}

  @Get()
  @ApiOkResponse({ type: GuestBookingDto })
  async find(@Param('token', TOKEN) token: string): Promise<GuestBookingDto> {
    return GuestBookingDto.from(await this.cancellation.find({ cancelToken: token }))
  }

  @Post('cancel')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @ApiOkResponse({ type: GuestBookingDto })
  @ApiConflictResponse({ description: 'The booking has already started.' })
  async cancel(@Param('token', TOKEN) token: string): Promise<GuestBookingDto> {
    return GuestBookingDto.from(await this.cancellation.cancel({ cancelToken: token }, 'guest'))
  }
}
