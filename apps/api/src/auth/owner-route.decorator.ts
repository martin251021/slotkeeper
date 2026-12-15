import { applyDecorators, UseGuards } from '@nestjs/common'
import {
  ApiNotFoundResponse,
  ApiSecurity,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'
import { OwnerAuthGuard } from './owner-auth.guard.js'

/**
 * The guard and its Swagger metadata in one, so a new owner controller cannot get one without
 * the other.
 *
 * @param requiresProfile Whether the routes need the owner's profile (404 otherwise).
 *   `false` for `/me`, where onboarding itself happens; its routes document the 404 themselves.
 */
export const OwnerRoute = ({ requiresProfile = true }: { requiresProfile?: boolean } = {}) => {
  return applyDecorators(
    ApiTags('owner'),
    ApiSecurity({ [INTERNAL_KEY_SCHEME]: [], bearer: [] }),
    ApiUnauthorizedResponse({ description: 'Missing or invalid internal key or session token.' }),
    ApiServiceUnavailableResponse({
      description: 'Owner sign-in is not configured on this server.',
    }),
    ...(requiresProfile
      ? [
          ApiNotFoundResponse({
            description: 'Signed in, but the profile is not created yet (first onboarding step).',
          }),
        ]
      : []),
    UseGuards(OwnerAuthGuard),
  )
}
