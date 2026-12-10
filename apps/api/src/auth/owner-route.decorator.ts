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
 * Marks a controller as part of the signed-in owner's area: guards it with `OwnerAuthGuard`
 * and documents what every owner route shares. Keeping the guard and its documentation in one
 * decorator means a new owner controller cannot get one without the other.
 *
 * @param requiresProfile Whether the routes need the owner's profile (404 otherwise).
 *   `false` for `/me`, where onboarding itself happens; its routes document the 404 themselves.
 */
export const OwnerRoute = ({ requiresProfile = true }: { requiresProfile?: boolean } = {}) => {
  return applyDecorators(
    ApiTags('owner'),
    // Both are required: the internal key and the owner's session token.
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
