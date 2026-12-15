import { timingSafeEqual } from 'node:crypto'
import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
  SetMetadata,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Reflector } from '@nestjs/core'
import { normalizeIp } from '@nestjs/throttler'
import type { Request } from 'express'
import type { EnvironmentVariables } from '../../config/env.validation.js'

export const INTERNAL_KEY_HEADER = 'x-internal-key'
export const CLIENT_IP_HEADER = 'x-client-ip'
export const INTERNAL_KEY_SCHEME = 'internal-key'

const IS_PUBLIC = 'internal-api:public'

export const Public = () => SetMetadata(IS_PUBLIC, true)

/**
 * IPv6 addresses are cut to their /64 network: one connection usually owns a whole /64,
 * so counting single addresses would let a guest dodge limits by rotating them.
 */
export const clientIp = (req: Request): string | undefined => {
  const ip = req.header(CLIENT_IP_HEADER)
  return ip ? normalizeIp(ip) : undefined
}

@Injectable()
export class InternalKeyGuard implements CanActivate {
  private readonly key: Buffer

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.key = Buffer.from(config.get('INTERNAL_API_KEY', { infer: true }))
  }

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ])
    if (isPublic) return true

    const given = context.switchToHttp().getRequest<Request>().header(INTERNAL_KEY_HEADER)
    if (given && this.matches(given)) return true
    throw new UnauthorizedException('Missing or invalid internal API key')
  }

  /** Constant-time comparison, so the key cannot be guessed from response timings. */
  private matches(given: string): boolean {
    const candidate = Buffer.from(given)
    return candidate.length === this.key.length && timingSafeEqual(candidate, this.key)
  }
}
