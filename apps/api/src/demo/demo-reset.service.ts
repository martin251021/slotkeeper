import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Cron } from '@nestjs/schedule'
import { DataSource } from 'typeorm'
import type { EnvironmentVariables } from '../config/env.validation.js'
import { resetDemoData } from './demo-data.js'

/**
 * Resets the demo calendar when the API starts and every night (DEMO_RESET=true).
 *
 * In production an uptime pinger keeps the free API from sleeping, so a reset on
 * startup alone would rarely run. The nightly reset clears visitors' bookings and
 * moves the sample bookings along with the current date.
 */
@Injectable()
export class DemoResetService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoResetService.name)

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    await this.reset()
  }

  @Cron('0 3 * * *', { name: 'demo-reset', timeZone: 'Europe/Bratislava' })
  async resetDaily(): Promise<void> {
    await this.reset()
  }

  private async reset(): Promise<void> {
    if (!this.config.get('DEMO_RESET', { infer: true })) return
    try {
      const user = await resetDemoData(this.dataSource)
      this.logger.log(`Demo calendar reset: /u/${user.slug}`)
    } catch (error) {
      // A failed reset must not keep the API from serving requests.
      this.logger.error('Demo reset failed', error instanceof Error ? error.stack : error)
    }
  }
}
