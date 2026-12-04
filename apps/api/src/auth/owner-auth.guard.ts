import { verifyToken } from '@clerk/backend'
import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  Logger,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Request } from 'express'
import type { EnvironmentVariables } from '../config/env.validation.js'

/** The signed-in owner, as stated by a verified Clerk session token. */
export interface OwnerIdentity {
  /** Clerk user ID (the token's sub), stored as users.auth_provider_id. */
  authProviderId: string
  /** Primary email; a custom claim added to the session token in the Clerk dashboard. */
  email: string
}

type OwnerRequest = Request & { owner?: OwnerIdentity }

/**
 * Lets a request through only with a valid Clerk session token of an owner
 * (`Authorization: Bearer <token>`), sent by the web server for the signed-in owner.
 *
 * The token is checked offline against Clerk's public key: signature, expiry, and that
 * it was issued for our web app (azp). The internal API key is still required on top.
 *
 * Without CLERK_JWT_KEY owner sign-in is off (503), while the public pages keep working.
 */
@Injectable()
export class OwnerAuthGuard implements CanActivate {
  private readonly logger = new Logger(OwnerAuthGuard.name)
  private readonly jwtKey: string | undefined
  private readonly authorizedParties: string[]

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    this.jwtKey = config.get('CLERK_JWT_KEY', { infer: true })
    this.authorizedParties = config.get('CLERK_AUTHORIZED_PARTIES', { infer: true })
    if (!this.jwtKey) {
      this.logger.warn('Owner sign-in is off: CLERK_JWT_KEY is not set')
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.jwtKey) throw new ServiceUnavailableException('Owner sign-in is not configured')

    const req = context.switchToHttp().getRequest<OwnerRequest>()
    const token = bearerToken(req)
    if (!token) throw new UnauthorizedException('Missing owner session token')

    let claims: Awaited<ReturnType<typeof verifyToken>>
    try {
      claims = await verifyToken(token, {
        jwtKey: this.jwtKey,
        authorizedParties: this.authorizedParties,
      })
    } catch {
      throw new UnauthorizedException('Invalid or expired owner session token')
    }

    const email = claims.email
    if (typeof email !== 'string' || email === '') {
      // The claim is configured per Clerk instance; see docs/deployment.md.
      throw new UnauthorizedException('Owner session token has no email claim')
    }

    req.owner = { authProviderId: claims.sub, email }
    return true
  }
}

function bearerToken(req: Request): string | undefined {
  // The scheme name is case-insensitive (RFC 9110).
  return req.header('authorization')?.match(/^bearer\s+(\S+)$/i)?.[1]
}

/** The owner verified by OwnerAuthGuard; use only on routes behind that guard. */
export const CurrentOwner = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const owner = context.switchToHttp().getRequest<OwnerRequest>().owner
  if (!owner) throw new Error('CurrentOwner used on a route without OwnerAuthGuard')
  return owner
})
