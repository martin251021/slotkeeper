import 'reflect-metadata'
import type { INestApplication } from '@nestjs/common'
import { Test } from '@nestjs/testing'
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql'
import request from 'supertest'
import { DataSource } from 'typeorm'
import { INTERNAL_KEY_HEADER } from '../src/common/internal-api/internal-api.js'
import { User } from '../src/users/user.entity.js'
import { foreignKey, INTERNAL_KEY, ownerToken, setTestEnv } from './support/test-env.js'

const PROFILE = {
  name: 'Jana',
  slug: 'jana',
  timezone: 'Europe/Prague',
  slotDurationMinutes: 45,
}

/** Owner sign-in (Clerk session token) and the owner's profile, over HTTP with a real Postgres. */
describe('owner API (/me)', () => {
  let container: StartedPostgreSqlContainer
  let app: INestApplication
  let dataSource: DataSource

  /** Requests as the web server sends them for a signed-in owner. */
  const asOwner = (token = ownerToken()) => {
    const server = request(app.getHttpServer())
    const auth = { [INTERNAL_KEY_HEADER]: INTERNAL_KEY, authorization: `Bearer ${token}` }
    return {
      get: () => server.get('/me').set(auth),
      put: (body: object) => server.put('/me').set(auth).send(body),
      putRules: (body: object) => server.put('/me/booking-rules').set(auth).send(body),
    }
  }

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start()
    setTestEnv(container.getConnectionUri())
    const { AppModule } = await import('../src/app.module.js')
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile()
    app = moduleRef.createNestApplication()
    await app.init()
    dataSource = app.get(DataSource)
  }, 120_000)

  afterAll(async () => {
    await app?.close()
    await container?.stop()
  })

  beforeEach(async () => {
    await dataSource.query('TRUNCATE users CASCADE')
  })

  describe('session token', () => {
    it('requires a token, and the internal key as well', async () => {
      await request(app.getHttpServer())
        .get('/me')
        .set(INTERNAL_KEY_HEADER, INTERNAL_KEY)
        .expect(401)
      await request(app.getHttpServer())
        .get('/me')
        .set('authorization', `Bearer ${ownerToken()}`)
        .expect(401)
    })

    it.each([
      ['signed with another key', () => ownerToken({}, foreignKey())],
      ['expired', () => ownerToken({ exp: Math.floor(Date.now() / 1000) - 120 })],
      ['issued for another site (azp)', () => ownerToken({ azp: 'https://evil.example' })],
      ['without azp', () => ownerToken({ azp: undefined })],
      ['without the email claim', () => ownerToken({ email: undefined })],
      ['tampered with', () => `${ownerToken()}x`],
    ])('rejects a token %s', async (_, token) => {
      const res = await asOwner(token()).get().expect(401)
      expect(res.body.message).toMatch(/session token/)
    })
  })

  describe('onboarding', () => {
    it('is 404 until the owner saves a profile, then returns it', async () => {
      await asOwner().get().expect(404)

      const saved = await asOwner().put(PROFILE).expect(200)
      expect(saved.body).toEqual({
        ...PROFILE,
        email: 'owner@example.com',
        onboarded: false,
        locationKind: null,
        locationDetails: null,
        bookingHorizonDays: 60,
        minNoticeMinutes: 120,
      })

      const res = await asOwner().get().expect(200)
      expect(res.body).toEqual(saved.body)
      const user = await dataSource.getRepository(User).findOneByOrFail({ slug: 'jana' })
      expect(user.authProviderId).toBe('user_owner')
    })

    it('updates the same owner and takes the email from the token', async () => {
      await asOwner().put(PROFILE).expect(200)
      const token = ownerToken({ email: 'new@example.com' })
      const res = await asOwner(token)
        .put({ ...PROFILE, name: 'Jana N.', slug: 'jana-n' })
        .expect(200)

      expect(res.body).toMatchObject({ name: 'Jana N.', slug: 'jana-n', email: 'new@example.com' })
      expect(await dataSource.getRepository(User).count()).toBe(1)
    })

    it('keeps onboarding finished when the settings change the profile', async () => {
      await asOwner().put(PROFILE).expect(200)
      // As the first save of the hours does it.
      await dataSource.getRepository(User).update({ slug: 'jana' }, { onboardedAt: new Date() })

      const res = await asOwner()
        .put({ ...PROFILE, timezone: 'Europe/London', slotDurationMinutes: 30 })
        .expect(200)
      expect(res.body).toMatchObject({ timezone: 'Europe/London', onboarded: true })
    })

    it('rejects invalid input', async () => {
      for (const body of [
        { ...PROFILE, slug: 'Jana Nováková' },
        { ...PROFILE, slug: 'ja' },
        { ...PROFILE, timezone: 'Mars/Olympus' },
        { ...PROFILE, slotDurationMinutes: 20 },
        { ...PROFILE, name: '   ' },
        { ...PROFILE, email: 'other@example.com' },
        { ...PROFILE, locationKind: 'phone', locationDetails: '+421 900 000 000' },
        { ...PROFILE, locationKind: 'video', locationDetails: 'http://meet.example.com/x' },
        { ...PROFILE, locationKind: 'video', locationDetails: 'meet with me' },
        { ...PROFILE, locationKind: 'in_person' },
        { ...PROFILE, locationKind: 'in_person', locationDetails: '   ' },
        { ...PROFILE, locationKind: 'in_person', locationDetails: 'x'.repeat(301) },
      ]) {
        await asOwner().put(body).expect(400)
      }
    })

    it('saves the meeting location, and clears it', async () => {
      const video = { locationKind: 'video', locationDetails: 'https://meet.example.com/jana' }
      const saved = await asOwner()
        .put({ ...PROFILE, ...video })
        .expect(200)
      expect(saved.body).toMatchObject(video)

      const address = { locationKind: 'in_person', locationDetails: 'Main St 1, Prague' }
      const moved = await asOwner()
        .put({ ...PROFILE, ...address, locationDetails: '  Main St 1, Prague  ' })
        .expect(200)
      expect(moved.body).toMatchObject(address)

      // A video call without a link: the owner sends one to each guest.
      const noLink = await asOwner()
        .put({ ...PROFILE, locationKind: 'video', locationDetails: '  ' })
        .expect(200)
      expect(noLink.body).toMatchObject({ locationKind: 'video', locationDetails: null })

      // No kind: the details are dropped with it, as the settings form leaves them out.
      const cleared = await asOwner()
        .put({ ...PROFILE, locationKind: null, locationDetails: 'Main St 1, Prague' })
        .expect(200)
      expect(cleared.body).toMatchObject({ locationKind: null, locationDetails: null })
    })

    it("explains a conflict with another owner's slug or email", async () => {
      await asOwner(ownerToken({ sub: 'user_other', email: 'other@example.com' }))
        .put({ ...PROFILE, slug: 'taken' })
        .expect(200)

      const slug = await asOwner()
        .put({ ...PROFILE, slug: 'taken' })
        .expect(409)
      expect(slug.body.message).toMatch(/address is already taken/)

      const email = await asOwner(ownerToken({ email: 'other@example.com' }))
        .put(PROFILE)
        .expect(409)
      expect(email.body.message).toMatch(/already uses this email/)
    })
  })

  describe('booking rules', () => {
    it('needs the profile first', async () => {
      await asOwner().putRules({ bookingHorizonDays: 30, minNoticeMinutes: 60 }).expect(404)
    })

    it('saves them and returns them with the profile', async () => {
      await asOwner().put(PROFILE).expect(200)
      const rules = { bookingHorizonDays: 14, minNoticeMinutes: 1440 }
      const saved = await asOwner().putRules(rules).expect(200)
      expect(saved.body).toEqual(rules)

      const res = await asOwner().get().expect(200)
      expect(res.body).toMatchObject(rules)
    })

    it('keeps them when the profile is saved again', async () => {
      await asOwner().put(PROFILE).expect(200)
      await asOwner().putRules({ bookingHorizonDays: 90, minNoticeMinutes: 30 }).expect(200)
      const res = await asOwner().put(PROFILE).expect(200)
      expect(res.body).toMatchObject({ bookingHorizonDays: 90, minNoticeMinutes: 30 })
    })

    it('accepts only the offered options', async () => {
      await asOwner().put(PROFILE).expect(200)
      for (const body of [
        { bookingHorizonDays: 45, minNoticeMinutes: 60 },
        { bookingHorizonDays: 30, minNoticeMinutes: 0 },
        { bookingHorizonDays: '30', minNoticeMinutes: 60 },
        { bookingHorizonDays: 30 },
      ]) {
        await asOwner().putRules(body).expect(400)
      }
    })
  })

  describe('email changed in Clerk', () => {
    const storedEmail = async () =>
      (await dataSource.getRepository(User).findOneByOrFail({ slug: 'jana' })).email

    it('is stored on the next request of the owner', async () => {
      await asOwner().put(PROFILE).expect(200)

      const res = await asOwner(ownerToken({ email: 'new@example.com' }))
        .get()
        .expect(200)

      expect(res.body.email).toBe('new@example.com')
      expect(await storedEmail()).toBe('new@example.com')
    })

    it('is stored by other owner routes as well', async () => {
      await asOwner().put(PROFILE).expect(200)

      await request(app.getHttpServer())
        .get('/me/availability')
        .set(INTERNAL_KEY_HEADER, INTERNAL_KEY)
        .set('authorization', `Bearer ${ownerToken({ email: 'new@example.com' })}`)
        .expect(200)

      expect(await storedEmail()).toBe('new@example.com')
    })

    it('keeps the old email when another owner already uses the new one', async () => {
      await asOwner(ownerToken({ sub: 'user_other', email: 'other@example.com' }))
        .put({ ...PROFILE, slug: 'other' })
        .expect(200)
      await asOwner().put(PROFILE).expect(200)

      const res = await asOwner(ownerToken({ email: 'other@example.com' }))
        .get()
        .expect(200)

      expect(res.body.email).toBe('owner@example.com')
      expect(await storedEmail()).toBe('owner@example.com')
    })
  })
})
