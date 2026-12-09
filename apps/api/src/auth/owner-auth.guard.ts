import { createPublicKey, type KeyObject } from 'node:crypto'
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
import { type JWTPayload, jwtVerify } from 'jose'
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
 * Verified with jose rather than Clerk's verifyToken: Clerk's PEM handling assumes a
 * 2048-bit RSA key and rejects every token from instances with larger keys.
 *
 * Without CLERK_JWT_KEY owner sign-in is off (503), while the public pages keep working.
 */
@Injectable()
export class OwnerAuthGuard implements CanActivate {
  private readonly logger = new Logger(OwnerAuthGuard.name)
  private readonly key: KeyObject | undefined
  private readonly authorizedParties: string[]

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const pem = config.get('CLERK_JWT_KEY', { infer: true })
    // Parsed once at startup, so a malformed key stops the API right away.
    this.key = pem ? createPublicKey(pem) : undefined
    this.authorizedParties = config.get('CLERK_AUTHORIZED_PARTIES', { infer: true })
    if (!this.key) {
      this.logger.warn('Owner sign-in is off: CLERK_JWT_KEY is not set')
    }
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.key) throw new ServiceUnavailableException('Owner sign-in is not configured')

    const req = context.switchToHttp().getRequest<OwnerRequest>()
    const token = bearerToken(req)
    if (!token) throw new UnauthorizedException('Missing owner session token')

    let claims: JWTPayload
    try {
      ;({ payload: claims } = await jwtVerify(token, this.key, {
        algorithms: ['RS256'],
        requiredClaims: ['sub', 'exp'],
        clockTolerance: 5, // seconds; Clerk tokens live 60 s
      }))
      if (typeof claims.azp !== 'string' || !this.authorizedParties.includes(claims.azp)) {
        throw new Error(`azp ${String(claims.azp)} is not an authorized party`)
      }
    } catch (error) {
      // The reason (e.g. ERR_JWT_EXPIRED, a foreign azp), never the token itself.
      this.logger.warn(`Owner session token rejected: ${rejectionReason(error)}`)
      throw new UnauthorizedException('Invalid or expired owner session token')
    }

    const email = claims.email
    if (typeof email !== 'string' || email === '') {
      // The claim is configured per Clerk instance; see docs/deployment.md.
      throw new UnauthorizedException('Owner session token has no email claim')
    }

    req.owner = { authProviderId: claims.sub as string, email }
    return true
  }
}

const rejectionReason = (error: unknown): string => {
  const { code, message } = (error ?? {}) as { code?: unknown; message?: unknown }
  return [code, message].filter((part) => typeof part === 'string').join(': ') || 'unknown'
}

const bearerToken = (req: Request): string | undefined => {
  // The scheme name is case-insensitive (RFC 9110).
  return req.header('authorization')?.match(/^bearer\s+(\S+)$/i)?.[1]
}

/** The owner verified by OwnerAuthGuard; use only on routes behind that guard. */
export const CurrentOwner = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const owner = context.switchToHttp().getRequest<OwnerRequest>().owner
  if (!owner) throw new Error('CurrentOwner used on a route without OwnerAuthGuard')
  return owner
})
