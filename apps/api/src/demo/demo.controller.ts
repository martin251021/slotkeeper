import { Controller, Get, Query } from '@nestjs/common'
import {
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { OwnerBookingsDto, OwnerBookingsQueryDto } from '../owner/dto/owner-bookings.dto.js'
import { OwnerProfileDto } from '../owner/dto/owner-profile.dto.js'
import { WeeklyAvailabilityDto } from '../owner/dto/weekly-availability.dto.js'
import { DemoOwnerService } from './demo-owner.service.js'

/**
 * The read-only demo of the owner area: what `/me`, `/me/bookings` and `/me/availability`
 * return, for the demo owner and without sign-in. Bookings are the sample ones only.
 */
@ApiTags('demo')
@ApiSecurity(INTERNAL_KEY_SCHEME)
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal API key.' })
@ApiTooManyRequestsResponse({ description: 'Too many requests for this guest.' })
@ApiNotFoundResponse({ description: 'The demo owner has not been seeded.' })
@Controller('demo')
export class DemoController {
  constructor(private readonly service: DemoOwnerService) {}

  @Get('profile')
  @ApiOkResponse({ type: OwnerProfileDto })
  profile(): Promise<OwnerProfileDto> {
    return this.service.profile()
  }

  @Get('bookings')
  @ApiOkResponse({ type: OwnerBookingsDto })
  bookings(@Query() query: OwnerBookingsQueryDto): Promise<OwnerBookingsDto> {
    return this.service.listBookings(query.scope)
  }

  @Get('availability')
  @ApiOkResponse({ type: WeeklyAvailabilityDto })
  availability(): Promise<WeeklyAvailabilityDto> {
    return this.service.weeklyAvailability()
  }
}
