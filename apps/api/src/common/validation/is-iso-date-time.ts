import { applyDecorators } from '@nestjs/common'
import { ApiProperty } from '@nestjs/swagger'
import { IsISO8601, Matches } from 'class-validator'

/**
 * An ISO 8601 date-time string with an explicit offset ("Z" or "±HH:MM"),
 * so that it always names a single instant.
 */
export const IsIsoDateTime = (description?: string): PropertyDecorator => {
  return applyDecorators(
    IsISO8601({ strict: true }),
    Matches(/(?:Z|[+-]\d{2}:\d{2})$/, {
      message: '$property must include a time zone offset (Z or ±HH:MM)',
    }),
    ApiProperty({
      type: String,
      format: 'date-time',
      example: '2026-01-05T08:00:00Z',
      description,
    }),
  )
}
