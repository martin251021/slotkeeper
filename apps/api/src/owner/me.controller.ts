import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common'
import {
  ApiBadRequestResponse,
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
import { OwnerProfileDto } from './dto/owner-profile.dto.js'
import { SaveOwnerProfileDto } from './dto/save-owner-profile.dto.js'
import { OwnerService } from './owner.service.js'

/** The signed-in owner's own profile. */
@ApiTags('owner')
// Both are required: the internal key and the owner's session token.
@ApiSecurity({ [INTERNAL_KEY_SCHEME]: [], bearer: [] })
@ApiUnauthorizedResponse({ description: 'Missing or invalid internal key or session token.' })
@ApiServiceUnavailableResponse({ description: 'Owner sign-in is not configured on this server.' })
@UseGuards(OwnerAuthGuard)
@Controller('me')
export class MeController {
  constructor(private readonly service: OwnerService) {}

  @Get()
  @ApiOkResponse({ type: OwnerProfileDto })
  @ApiNotFoundResponse({ description: 'Signed in, but onboarding is not finished yet.' })
  async get(@CurrentOwner() owner: OwnerIdentity): Promise<OwnerProfileDto> {
    return OwnerProfileDto.from(await this.service.get(owner))
  }

  /** Onboarding (creates the profile) and settings (updates it). */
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
