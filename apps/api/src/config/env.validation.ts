import { plainToInstance, Transform } from 'class-transformer'
import {
  ArrayNotEmpty,
  Contains,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator'

/** scheme://host[:port], nothing after it. */
const ORIGIN = /^https?:\/\/[^/\s]+$/

export class EnvironmentVariables {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: 'development' | 'production' | 'test' = 'development'

  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 4000

  @IsString()
  DATABASE_URL!: string

  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  DB_SSL = false

  @IsString()
  @MinLength(32)
  INTERNAL_API_KEY!: string

  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  @Contains('BEGIN PUBLIC KEY')
  CLERK_JWT_KEY?: string

  /** Comma-separated exact origins: Clerk compares azp as a string, so no path or trailing slash. */
  @Transform(({ value }) =>
    typeof value === 'string'
      ? value
          .split(',')
          .map((origin) => origin.trim())
          .filter(Boolean)
      : value,
  )
  @ValidateIf((env: EnvironmentVariables) => env.CLERK_JWT_KEY !== undefined)
  @ArrayNotEmpty({ message: 'CLERK_AUTHORIZED_PARTIES is required when CLERK_JWT_KEY is set' })
  @Matches(ORIGIN, {
    each: true,
    message:
      'CLERK_AUTHORIZED_PARTIES must be origins like https://example.com (no path or trailing slash)',
  })
  CLERK_AUTHORIZED_PARTIES: string[] = []

  /** Reset the demo calendar (/u/demo) when the API starts and daily at 03:00; on in production. */
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  DEMO_RESET = false

  /** Needs sending access. Without it, emails are only logged, not sent. */
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  @Matches(/^re_/, { message: 'RESEND_API_KEY must be a Resend API key (re_…)' })
  RESEND_API_KEY?: string

  /** Sender of the emails, on the domain verified in Resend, e.g. `Slotkeeper <noreply@…>`. */
  @ValidateIf((env: EnvironmentVariables) => env.RESEND_API_KEY !== undefined)
  @Matches(/^([^<>]*<)?[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+>?$/, {
    message: 'MAIL_FROM must be an email address, optionally with a name: Name <email>',
  })
  MAIL_FROM?: string

  /** Origin of the web app, for links in emails (no path or trailing slash). */
  @ValidateIf((env: EnvironmentVariables) => env.RESEND_API_KEY !== undefined)
  @Matches(ORIGIN, { message: 'WEB_URL must be an origin like https://example.com' })
  WEB_URL?: string

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL = 'info'
}

export const validateEnv = (config: Record<string, unknown>): EnvironmentVariables => {
  const validated = plainToInstance(EnvironmentVariables, config, {
    exposeDefaultValues: true,
  })
  const errors = validateSync(validated, { skipMissingProperties: false })

  if (errors.length > 0) {
    const details = errors
      .map((e) => `  - ${e.property}: ${Object.values(e.constraints ?? {}).join(', ')}`)
      .join('\n')
    throw new Error(`Invalid environment configuration:\n${details}`)
  }

  return validated
}
