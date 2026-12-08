import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common'
import { ApiConflictResponse, ApiNotFoundResponse, ApiOkResponse } from '@nestjs/swagger'
import { CurrentOwner, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { OwnerRoute } from '../auth/owner-route.decorator.js'
import {
  OwnerBookingDto,
  OwnerBookingsDto,
  OwnerBookingsQueryDto,
} from './dto/owner-bookings.dto.js'
import { OwnerBookingsService } from './owner-bookings.service.js'

/** The bookings guests made with the signed-in owner. */
@OwnerRoute()
@Controller('me/bookings')
export class BookingsController {
  constructor(private readonly service: OwnerBookingsService) {}

  @Get()
  @ApiOkResponse({ type: OwnerBookingsDto })
  list(
    @CurrentOwner() owner: OwnerIdentity,
    @Query() query: OwnerBookingsQueryDto,
  ): Promise<OwnerBookingsDto> {
    return this.service.list(owner, query.scope)
  }

  /**
   * Cancels a booking that has not started yet; the slot becomes free again. Cancelling a
   * cancelled booking again returns it unchanged. The guest is not notified (no emails yet).
   */
  @Post(':id/cancel')
  @HttpCode(200)
  @ApiOkResponse({ type: OwnerBookingDto })
  @ApiNotFoundResponse({ description: 'No such booking of this owner.' })
  @ApiConflictResponse({ description: 'The booking has already started.' })
  cancel(
    @CurrentOwner() owner: OwnerIdentity,
    @Param(
      'id',
      new ParseUUIDPipe({ exceptionFactory: () => new NotFoundException('Booking not found') }),
    )
    id: string,
  ): Promise<OwnerBookingDto> {
    return this.service.cancel(owner, id)
  }
}
