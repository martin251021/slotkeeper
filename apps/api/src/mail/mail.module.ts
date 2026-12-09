import { Module } from '@nestjs/common'
import { BookingNotifier } from './booking-notifier.js'
import { Mailer } from './mailer.js'

/** Emails about bookings, sent through Resend (only logged without `RESEND_API_KEY`). */
@Module({
  providers: [Mailer, BookingNotifier],
  exports: [BookingNotifier],
})
export class MailModule {}
