import { Controller, Get } from '@nestjs/common'
import { ApiTags } from '@nestjs/swagger'
import { HealthCheck, HealthCheckService, TypeOrmHealthIndicator } from '@nestjs/terminus'
import { Public } from '../common/internal-api/internal-api.js'

/** Polled by the host and an uptime pinger, so no internal key is needed. */
@Public()
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: TypeOrmHealthIndicator,
  ) {}

  @Get()
  @HealthCheck()
  check() {
    return this.health.check([() => this.db.pingCheck('database')])
  }

  /**
   * Liveness without the database. The host's health check and the uptime pinger that
   * keeps the free API awake use this one, so that Neon can still suspend when idle.
   */
  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' }
  }
}
