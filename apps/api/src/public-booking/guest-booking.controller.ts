import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common'
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { Throttle } from '@nestjs/throttler'
import { BookingCancellationService } from '../bookings/booking-cancellation.service.js'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { GuestBookingDto } from './dto/public-booking.responses.js'

/** A malformed token is just an unknown one. */
const TOKEN = new ParseUUIDPipe({
  exceptionFactory: () => new NotFoundException('Booking not found'),
})

/** The guest's own booking, reached through the secret cancel token. No sign-in. */
@ApiTags('public')
@ApiSecurity(INTERNAL_KEY_SCHEME)
@ApiNotFoundResponse({ description: 'No booking with this token.' })
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal API key.' })
@ApiTooManyRequestsResponse({ description: 'Too many requests for this guest.' })
@Controller('public/bookings/:token')
export class GuestBookingController {
  constructor(private readonly cancellation: BookingCancellationService) {}

  @Get()
  @ApiOkResponse({ type: GuestBookingDto })
  async find(@Param('token', TOKEN) token: string): Promise<GuestBookingDto> {
    return GuestBookingDto.from(await this.cancellation.find({ cancelToken: token }))
  }

  /**
   * Cancels the booking if it has not started yet; the slot becomes free again.
   * Cancelling a cancelled booking again returns it unchanged.
   */
  @Post('cancel')
  @HttpCode(200)
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  @ApiOkResponse({ type: GuestBookingDto })
  @ApiConflictResponse({ description: 'The booking has already started.' })
  async cancel(@Param('token', TOKEN) token: string): Promise<GuestBookingDto> {
    return GuestBookingDto.from(await this.cancellation.cancel({ cancelToken: token }, 'guest'))
  }
}
