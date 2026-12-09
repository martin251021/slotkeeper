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

describe('validateEnv: email', () => {
  const MAIL = {
    RESEND_API_KEY: 're_test_123',
    MAIL_FROM: 'Slotkeeper <noreply@mail.slotkeeper.dev>',
    WEB_URL: 'https://slotkeeper.dev',
  }

  it('runs without Resend (emails only logged), also with the empty values from .env.example', () => {
    expect(validateEnv(BASE).RESEND_API_KEY).toBeUndefined()
    expect(
      validateEnv({ ...BASE, RESEND_API_KEY: '', MAIL_FROM: '', WEB_URL: '' }).RESEND_API_KEY,
    ).toBeUndefined()
  })

  it('reads the key, the sender and the web origin', () => {
    expect(validateEnv({ ...BASE, ...MAIL })).toMatchObject(MAIL)
    expect(
      validateEnv({ ...BASE, ...MAIL, MAIL_FROM: 'noreply@mail.slotkeeper.dev' }).MAIL_FROM,
    ).toBe('noreply@mail.slotkeeper.dev')
  })

  it.each(['MAIL_FROM', 'WEB_URL'])('requires %s once the key is set', (name) => {
    expect(() => validateEnv({ ...BASE, ...MAIL, [name]: undefined })).toThrow(name)
  })

  it.each([
    ['RESEND_API_KEY', 'sk_live_abc'],
    ['MAIL_FROM', 'Slotkeeper'],
    ['WEB_URL', 'https://slotkeeper.dev/'],
  ])('rejects %s=%s', (name, value) => {
    expect(() => validateEnv({ ...BASE, ...MAIL, [name]: value })).toThrow(name)
  })
})
