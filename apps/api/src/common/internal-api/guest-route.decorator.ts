import { applyDecorators } from '@nestjs/common'
import {
  ApiSecurity,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger'
import { INTERNAL_KEY_SCHEME } from './internal-api.js'

export const GuestRoute = (tag: 'public' | 'demo') => {
  return applyDecorators(
    ApiTags(tag),
    ApiSecurity(INTERNAL_KEY_SCHEME),
    ApiUnauthorizedResponse({ description: 'Missing or invalid internal API key.' }),
    ApiTooManyRequestsResponse({ description: 'Too many requests for this guest.' }),
  )
}
