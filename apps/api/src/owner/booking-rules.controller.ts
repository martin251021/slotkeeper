import { Body, Controller, Put } from '@nestjs/common'
import { ApiBadRequestResponse, ApiOkResponse } from '@nestjs/swagger'
import { CurrentOwner, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { OwnerRoute } from '../auth/owner-route.decorator.js'
import { BookingRulesDto } from './dto/booking-rules.dto.js'
import { OwnerService } from './owner.service.js'

/** The signed-in owner's booking rules. They are read with the profile (`GET /me`). */
@OwnerRoute()
@Controller('me/booking-rules')
export class BookingRulesController {
  constructor(private readonly service: OwnerService) {}

  @Put()
  @ApiOkResponse({ type: BookingRulesDto })
  @ApiBadRequestResponse({ description: 'A value that is not one of the offered options.' })
  async save(
    @CurrentOwner() owner: OwnerIdentity,
    @Body() dto: BookingRulesDto,
  ): Promise<BookingRulesDto> {
    return BookingRulesDto.from(await this.service.saveBookingRules(owner, dto))
  }
}
