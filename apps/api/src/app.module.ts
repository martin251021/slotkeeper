import { Module, ValidationPipe } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_PIPE } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import { LoggerModule } from 'nestjs-pino'
import { DatabaseExceptionFilter } from './common/filters/database-exception.filter.js'
import { type EnvironmentVariables, validateEnv } from './config/env.validation.js'
import { buildDataSourceOptions } from './database/database.options.js'
import { HealthModule } from './health/health.module.js'
import { PublicBookingModule } from './public-booking/public-booking.module.js'

type Config = ConfigService<EnvironmentVariables, true>

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),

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
          autoLogging: { ignore: (req) => req.url === '/health' },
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

    HealthModule,
    PublicBookingModule,
  ],
  providers: [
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
