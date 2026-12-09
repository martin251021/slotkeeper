import { applyDecorators } from '@nestjs/common'
import {
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { INTERNAL_KEY_SCHEME } from './internal-api.js'

/**
 * Documents a controller the web server calls for a guest (no sign-in): it needs the internal
 * key, and rate limits count per guest. Not to be confused with `@Public()`, which drops the
 * internal key altogether.
 */
export const GuestRoute = (tag: 'public' | 'demo') => {
  return applyDecorators(
    ApiTags(tag),
    ApiSecurity(INTERNAL_KEY_SCHEME),
    ApiUnauthorizedResponse({ description: 'Missing or invalid internal API key.' }),
    ApiTooManyRequestsResponse({ description: 'Too many requests for this guest.' }),
  )
}
