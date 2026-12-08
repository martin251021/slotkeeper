import { Module, ValidationPipe } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core'
import { ScheduleModule } from '@nestjs/schedule'
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { TypeOrmModule } from '@nestjs/typeorm'
import type { Request } from 'express'
import { LoggerModule } from 'nestjs-pino'
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter.js'
import {
  clientIp,
  INTERNAL_KEY_HEADER,
  InternalKeyGuard,
} from './common/internal-api/internal-api.js'
import { type EnvironmentVariables, validateEnv } from './config/env.validation.js'
import { buildDataSourceOptions } from './database/database.options.js'
import { DemoModule } from './demo/demo.module.js'
import { HealthModule } from './health/health.module.js'
import { OwnerModule } from './owner/owner.module.js'
import { PublicBookingModule } from './public-booking/public-booking.module.js'

type Config = ConfigService<EnvironmentVariables, true>

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Cron jobs (the daily demo reset).
    ScheduleModule.forRoot(),

    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: Config) => ({
        pinoHttp: {
          level: config.get('LOG_LEVEL', { infer: true }),
          // Human-readable logs locally, JSON lines elsewhere.
          transport:
            config.get('NODE_ENV', { infer: true }) === 'development'
              ? { target: 'pino-pretty', options: { singleLine: true } }
              : undefined,
          autoLogging: { ignore: (req) => req.url?.startsWith('/health') ?? false },
          // Request headers are logged; secrets must not end up in the logs.
          redact: [
            `req.headers["${INTERNAL_KEY_HEADER}"]`,
            'req.headers.authorization',
            'req.headers.cookie',
          ],
        },
      }),
    }),

    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: Config) => ({
        ...buildDataSourceOptions({
          databaseUrl: config.get('DATABASE_URL', { infer: true }),
          ssl: config.get('DB_SSL', { infer: true }),
        }),
        // Apply pending migrations on startup.
        migrationsRun: true,
      }),
    }),

    // Limits count per guest: the tracker is the IP the web server reports. Requests
    // the web server makes on its own (e.g. cached profile loads) are not limited.
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 60 }],
      getTracker: (req) => clientIp(req as Request) ?? 'web-server',
      skipIf: (context) => !clientIp(context.switchToHttp().getRequest<Request>()),
    }),

    HealthModule,
    PublicBookingModule,
    OwnerModule,
    DemoModule,
  ],
  providers: [
    // Guards run in this order: first the internal key, then the rate limit.
    { provide: APP_GUARD, useClass: InternalKeyGuard },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    },
    { provide: APP_FILTER, useClass: DatabaseExceptionFilter },
  ],
})
export class AppModule {}
