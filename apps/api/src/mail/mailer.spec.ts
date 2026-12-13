import type { ConfigService } from '@nestjs/config'
import type { EnvironmentVariables } from '../config/env.validation.js'
import { type Email, Mailer } from './mailer.js'

const send = vi.fn()

vi.mock('resend', () => ({
  Resend: class {
    emails = { send }
  },
}))

const config = (env: Partial<EnvironmentVariables>) =>
  ({ get: (key: keyof EnvironmentVariables) => env[key] }) as ConfigService<
    EnvironmentVariables,
    true
  >

const email: Email = {
  id: 'booking-confirmed/b1',
  to: 'jana@example.com',
  subject: 'Booked',
  text: 'Hi',
  html: '<p>Hi</p>',
  attachments: [
    { filename: 'invite.ics', content: 'BEGIN:VCALENDAR', contentType: 'text/calendar' },
  ],
}

describe('Mailer', () => {
  const mailer = new Mailer(
    config({ RESEND_API_KEY: 're_test', MAIL_FROM: 'Slotkeeper <noreply@slotkeeper.test>' }),
  )

  beforeEach(() => {
    send.mockReset()
  })

  it('sends with an idempotency key and a timeout signal', async () => {
    send.mockResolvedValue({ data: { id: 'r1' }, error: null })
    expect(await mailer.send(email)).toBe(true)

    const [message, options] = send.mock.calls[0]
    expect(message).toMatchObject({ from: 'Slotkeeper <noreply@slotkeeper.test>', to: email.to })
    expect(message.attachments[0].content).toEqual(Buffer.from('BEGIN:VCALENDAR'))
    expect(options.idempotencyKey).toBe('booking-confirmed/b1')
    expect(options.signal).toBeInstanceOf(AbortSignal)
    expect(options.signal.aborted).toBe(false)
  })

  it('reports an error from Resend, such as an aborted request, as not sent', async () => {
    send.mockResolvedValue({
      data: null,
      error: { name: 'application_error', message: 'Unable to fetch data.' },
    })
    expect(await mailer.send(email)).toBe(false)
  })

  it('never throws', async () => {
    send.mockRejectedValue(new Error('boom'))
    expect(await mailer.send(email)).toBe(false)
  })

  it('sends nothing without an API key', async () => {
    expect(await new Mailer(config({})).send(email)).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })
})
