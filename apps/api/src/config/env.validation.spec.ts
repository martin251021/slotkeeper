import { validateEnv } from './env.validation.js'

const BASE = {
  DATABASE_URL: 'postgres://localhost/test',
  INTERNAL_API_KEY: 'a-local-key-that-is-at-least-32-chars',
}
const PEM = '-----BEGIN PUBLIC KEY-----\nMIIB\n-----END PUBLIC KEY-----'

describe('validateEnv: Clerk', () => {
  it('runs without Clerk (owner sign-in off), also with the empty values from .env.example', () => {
    expect(validateEnv(BASE).CLERK_JWT_KEY).toBeUndefined()
    expect(validateEnv({ ...BASE, CLERK_JWT_KEY: '' }).CLERK_JWT_KEY).toBeUndefined()
  })

  it('reads the key and a comma-separated list of origins', () => {
    const env = validateEnv({
      ...BASE,
      CLERK_JWT_KEY: PEM,
      CLERK_AUTHORIZED_PARTIES: 'https://slotkeeper.dev, http://localhost:3300',
    })
    expect(env.CLERK_AUTHORIZED_PARTIES).toEqual([
      'https://slotkeeper.dev',
      'http://localhost:3300',
    ])
  })

  it('requires origins once the key is set', () => {
    expect(() => validateEnv({ ...BASE, CLERK_JWT_KEY: PEM })).toThrow(/CLERK_AUTHORIZED_PARTIES/)
  })

  it.each(['https://slotkeeper.dev/', 'https://slotkeeper.dev/dashboard', 'slotkeeper.dev'])(
    'rejects %s as an origin (Clerk compares exact strings)',
    (origin) => {
      expect(() =>
        validateEnv({ ...BASE, CLERK_JWT_KEY: PEM, CLERK_AUTHORIZED_PARTIES: origin }),
      ).toThrow(/must be origins/)
    },
  )

  it('rejects a key that is not a PEM public key', () => {
    expect(() =>
      validateEnv({ ...BASE, CLERK_JWT_KEY: 'pk_test_abc', CLERK_AUTHORIZED_PARTIES: 'http://a' }),
    ).toThrow(/CLERK_JWT_KEY/)
  })
})
