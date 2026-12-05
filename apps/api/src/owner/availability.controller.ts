import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { CurrentOwner, OwnerAuthGuard, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { WeeklyAvailabilityDto } from './dto/weekly-availability.dto.js'
import { OwnerAvailabilityService } from './owner-availability.service.js'

/** The signed-in owner's weekly schedule (local time, owner's time zone). */
@ApiTags('owner')
@ApiSecurity({ [INTERNAL_KEY_SCHEME]: [], bearer: [] })
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal key or session token.' })
@ApiServiceUnavailableResponse({ description: 'Owner sign-in is not configured on this server.' })
@ApiNotFoundResponse({ description: 'Signed in, but onboarding is not finished yet.' })
@UseGuards(OwnerAuthGuard)
@Controller('me/availability')
export class AvailabilityController {
  constructor(private readonly service: OwnerAvailabilityService) {}

  @Get()
  @ApiOkResponse({ type: WeeklyAvailabilityDto })
  get(@CurrentOwner() owner: OwnerIdentity): Promise<WeeklyAvailabilityDto> {
    return this.service.get(owner)
  }

  /** Replaces the whole weekly schedule. */
  @Put()
  @ApiOkResponse({ type: WeeklyAvailabilityDto })
  @ApiBadRequestResponse({ description: 'Invalid times, or windows that overlap.' })
  replace(
    @CurrentOwner() owner: OwnerIdentity,
    @Body() dto: WeeklyAvailabilityDto,
  ): Promise<WeeklyAvailabilityDto> {
    return this.service.replace(owner, dto)
  }
}
