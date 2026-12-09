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

  /** Shared secret the web server sends with every call; see common/internal-api. */
  @IsString()
  @MinLength(32)
  INTERNAL_API_KEY!: string

  /**
   * Clerk's JWT public key (PEM): verifies owner session tokens without calling Clerk.
   * Optional so the public pages run without a Clerk account; owner sign-in is then off.
   */
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  @Contains('BEGIN PUBLIC KEY')
  CLERK_JWT_KEY?: string

  /**
   * Web origins whose owner tokens are accepted (the token's azp claim), comma-separated.
   * Exact origins: Clerk compares them as strings, so no path and no trailing slash.
   */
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

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL = 'info'
}

/**
 * Fails fast on startup when the environment is incomplete or malformed,
 * instead of crashing later on the first request that needs the value.
 */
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
