import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Resend } from 'resend'
import type { EnvironmentVariables } from '../config/env.validation.js'

/** One email, rendered. */
export type Email = {
  /**
   * Names the email without personal data, e.g. `booking-confirmed/<booking id>`. Used in logs
   * and as Resend's idempotency key, so a repeated send of the same email goes out only once.
   */
  id: string
  to: string
  /** Where replies go: the other side of the booking, as the sender is a no-reply address. */
  replyTo?: string
  subject: string
  text: string
  html: string
  attachments?: Attachment[]
}

export type Attachment = { filename: string; content: string; contentType: string }

/** A slow Resend must not hold up the booking that triggered the email. */
const SEND_TIMEOUT_MS = 5_000

/**
 * Sends emails through Resend. Without `RESEND_API_KEY` it only logs that an email was
 * not sent, so the app runs (and its tests pass) without a Resend account.
 */
@Injectable()
export class Mailer {
  private readonly logger = new Logger(Mailer.name)
  private readonly resend: Resend | null
  private readonly from: string

  constructor(config: ConfigService<EnvironmentVariables, true>) {
    const key = config.get('RESEND_API_KEY', { infer: true })
    this.resend = key ? new Resend(key) : null
    this.from = config.get('MAIL_FROM', { infer: true }) ?? ''
  }

  /**
   * Sends one email and returns whether Resend accepted it. Never throws: an email is a
   * side effect of a booking that has already been saved, so a failure is only logged.
   */
  async send(email: Email): Promise<boolean> {
    if (!this.resend) {
      this.logger.log(`Email ${email.id} not sent: RESEND_API_KEY is not set`)
      return false
    }

    try {
      const { id, attachments, ...message } = email
      const { error } = await withTimeout(
        this.resend.emails.send(
          {
            from: this.from,
            ...message,
            // Resend reads a string as base64; a Buffer is sent as it is.
            attachments: attachments?.map((file) => ({
              ...file,
              content: Buffer.from(file.content),
            })),
          },
          { idempotencyKey: id },
        ),
        SEND_TIMEOUT_MS,
      )
      if (error) {
        this.logger.error(`Email ${id} failed: ${error.name}: ${error.message}`)
        return false
      }
      return true
    } catch (error) {
      this.logger.error(`Email ${email.id} failed`, error instanceof Error ? error.stack : error)
      return false
    }
  }
}

const withTimeout = <T>(promise: Promise<T>, ms: number): Promise<T> => {
  let timer: NodeJS.Timeout | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${ms} ms`)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}
