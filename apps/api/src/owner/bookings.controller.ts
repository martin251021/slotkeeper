import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentOwner, OwnerAuthGuard, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { OwnerBookingsDto, OwnerBookingsQueryDto } from './dto/owner-bookings.dto.js'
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
}
