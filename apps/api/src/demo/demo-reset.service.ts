import { Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { DataSource } from 'typeorm'
import type { EnvironmentVariables } from '../config/env.validation.js'
import { resetDemoData } from './demo-data.js'

/**
 * Resets the demo calendar when the API starts (DEMO_RESET_ON_START=true).
 *
 * The free hosting plan stops the API after a while without traffic, so in
 * production this runs whenever the API wakes up: each new visitor gets a clean
 * demo, and the sample bookings move along with the current date.
 */
@Injectable()
export class DemoResetService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DemoResetService.name)

  constructor(
    private readonly dataSource: DataSource,
    private readonly config: ConfigService<EnvironmentVariables, true>,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!this.config.get('DEMO_RESET_ON_START', { infer: true })) return
    try {
      const user = await resetDemoData(this.dataSource)
      this.logger.log(`Demo calendar reset: /u/${user.slug}`)
    } catch (error) {
      // A failed reset must not keep the API from serving requests.
      this.logger.error('Demo reset failed', error instanceof Error ? error.stack : error)
    }
  }
}
