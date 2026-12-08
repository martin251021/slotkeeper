import { Body, Controller, Get, Put } from '@nestjs/common'
import { ApiBadRequestResponse, ApiOkResponse } from '@nestjs/swagger'
import { CurrentOwner, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { OwnerRoute } from '../auth/owner-route.decorator.js'
import { WeeklyAvailabilityDto } from './dto/weekly-availability.dto.js'
import { OwnerAvailabilityService } from './owner-availability.service.js'

/** The signed-in owner's weekly schedule (local time, owner's time zone). */
@OwnerRoute()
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
