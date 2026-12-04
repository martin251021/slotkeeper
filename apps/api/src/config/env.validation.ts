import { plainToInstance, Transform } from 'class-transformer'
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsString,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator'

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

  /** Reset the demo calendar (/u/demo) every time the API starts; on in production. */
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  DEMO_RESET_ON_START = false

  @IsIn(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
  LOG_LEVEL = 'info'
}

/**
 * Fails fast on startup when the environment is incomplete or malformed,
 * instead of crashing later on the first request that needs the value.
 */
export function validateEnv(config: Record<string, unknown>): EnvironmentVariables {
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
