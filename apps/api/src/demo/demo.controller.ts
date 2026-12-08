import { Controller, Get, Query } from '@nestjs/common'
import { ApiNotFoundResponse, ApiOkResponse } from '@nestjs/swagger'
import { GuestRoute } from '../common/internal-api/guest-route.decorator.js'
import { OwnerBookingsQueryDto } from '../owner/dto/owner-bookings.dto.js'
import { OwnerProfileDto } from '../owner/dto/owner-profile.dto.js'
import { WeeklyAvailabilityDto } from '../owner/dto/weekly-availability.dto.js'
import { DemoOwnerService } from './demo-owner.service.js'
import { DemoBookingsDto } from './dto/demo-bookings.dto.js'

/**
 * The read-only demo of the owner area: what `/me`, `/me/bookings` and `/me/availability`
 * return, for the demo owner and without sign-in. Sample bookings come in full,
 * visitors' bookings anonymized (time and status only).
 */
@GuestRoute('demo')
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
  @ApiOkResponse({ type: DemoBookingsDto })
  bookings(@Query() query: OwnerBookingsQueryDto): Promise<DemoBookingsDto> {
    return this.service.listBookings(query.scope)
  }

  @Get('availability')
  @ApiOkResponse({ type: WeeklyAvailabilityDto })
  availability(): Promise<WeeklyAvailabilityDto> {
    return this.service.weeklyAvailability()
  }
}
