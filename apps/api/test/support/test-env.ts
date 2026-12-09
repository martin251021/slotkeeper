import { generateKeyPairSync, sign } from 'node:crypto'

export const INTERNAL_KEY = 'e2e-internal-key-of-at-least-32-chars'
export const WEB_ORIGIN = 'http://localhost:3300'

/**
 * Stands in for Clerk's signing key (3072-bit RSA, like real Clerk instances): tokens signed
 * here verify against TEST_JWT_PUBLIC_KEY.
 */
const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 3072 })
const TEST_JWT_PUBLIC_KEY = publicKey.export({ type: 'spki', format: 'pem' }).toString()

/**
 * The environment AppModule validates on import. Set it before importing AppModule:
 * ConfigModule reads process.env at that moment.
 */
export const setTestEnv = (databaseUrl: string, extra: Record<string, string> = {}): void => {
  Object.assign(process.env, {
    DATABASE_URL: databaseUrl,
    LOG_LEVEL: 'silent',
    INTERNAL_API_KEY: INTERNAL_KEY,
    CLERK_JWT_KEY: TEST_JWT_PUBLIC_KEY,
    CLERK_AUTHORIZED_PARTIES: WEB_ORIGIN,
    // Never the Resend key from a local .env: tests must not send real emails.
    RESEND_API_KEY: '',
    MAIL_FROM: '',
    WEB_URL: '',
    ...extra,
  })
}

const base64url = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')

/**
 * A session token shaped like Clerk's (RS256, default claims plus our email claim).
 * `claims` overrides or removes (undefined) single claims; `key` signs with another key.
 */
export const ownerToken = (claims: Record<string, unknown> = {}, key = privateKey): string => {
  const now = Math.floor(Date.now() / 1000)
  const payload = Object.fromEntries(
    Object.entries({
      sub: 'user_owner',
      email: 'owner@example.com',
      azp: WEB_ORIGIN,
      iss: 'https://test.clerk.accounts.dev',
      sid: 'sess_test',
      iat: now,
      nbf: now - 5,
      exp: now + 60,
      ...claims,
    }).filter(([, value]) => value !== undefined),
  )
  // cat marks Clerk session tokens; kept so the tokens look like the real ones.
  const header = { alg: 'RS256', typ: 'JWT', kid: 'ins_test', cat: 'cl_B7d4PD111AAA' }
  const unsigned = `${base64url(header)}.${base64url(payload)}`
  return `${unsigned}.${sign('sha256', Buffer.from(unsigned), key).toString('base64url')}`
}

/** A key Clerk never used: tokens signed with it must be rejected. */
export const foreignKey = () => generateKeyPairSync('rsa', { modulusLength: 3072 }).privateKey
