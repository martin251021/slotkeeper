import { type ExecutionContext, ServiceUnavailableException } from '@nestjs/common'
import type { ConfigService } from '@nestjs/config'
import type { EnvironmentVariables } from '../config/env.validation.js'
import { OwnerAuthGuard } from './owner-auth.guard.js'

/** Token verification itself is covered end to end in test/owner.e2e-spec.ts. */
describe('OwnerAuthGuard without Clerk configured', () => {
  it('answers 503 instead of letting anyone through', async () => {
    const config = { get: () => undefined } as unknown as ConfigService<EnvironmentVariables, true>
    const guard = new OwnerAuthGuard(config)

    await expect(guard.canActivate({} as ExecutionContext)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    )
  })
})
