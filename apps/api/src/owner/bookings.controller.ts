import {
  Controller,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import {
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentOwner, OwnerAuthGuard, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import {
  OwnerBookingDto,
  OwnerBookingsDto,
  OwnerBookingsQueryDto,
} from './dto/owner-bookings.dto.js'
import { OwnerBookingsService } from './owner-bookings.service.js'

/** The bookings guests made with the signed-in owner. */
@ApiTags('owner')
@ApiSecurity({ [INTERNAL_KEY_SCHEME]: [], bearer: [] })
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal key or session token.' })
@ApiServiceUnavailableResponse({ description: 'Owner sign-in is not configured on this server.' })
@ApiNotFoundResponse({ description: 'Signed in, but onboarding is not finished yet.' })
@UseGuards(OwnerAuthGuard)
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
