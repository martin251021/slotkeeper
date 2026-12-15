import { Body, Controller, Get, Put } from '@nestjs/common'
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
} from '@nestjs/swagger'
import { CurrentOwner, type OwnerIdentity } from '../auth/owner-auth.guard.js'
import { OwnerRoute } from '../auth/owner-route.decorator.js'
import { OwnerProfileDto } from './dto/owner-profile.dto.js'
import { SaveOwnerProfileDto } from './dto/save-owner-profile.dto.js'
import { OwnerService } from './owner.service.js'

/** The profile is created here (onboarding), so only GET requires it. */
@OwnerRoute({ requiresProfile: false })
@Controller('me')
export class MeController {
  constructor(private readonly service: OwnerService) {}

  @Get()
  @ApiOkResponse({ type: OwnerProfileDto })
  @ApiNotFoundResponse({
    description: 'Signed in, but the profile is not created yet (first onboarding step).',
  })
  async get(@CurrentOwner() owner: OwnerIdentity): Promise<OwnerProfileDto> {
    return OwnerProfileDto.from(await this.service.get(owner))
  }

  @Put()
  @ApiOkResponse({ type: OwnerProfileDto })
  @ApiBadRequestResponse({ description: 'Invalid input.' })
  @ApiConflictResponse({ description: 'The slug or the email is used by another owner.' })
  async save(
    @CurrentOwner() owner: OwnerIdentity,
    @Body() dto: SaveOwnerProfileDto,
  ): Promise<OwnerProfileDto> {
    return OwnerProfileDto.from(await this.service.save(owner, dto))
  }
}
