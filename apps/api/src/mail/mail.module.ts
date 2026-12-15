import { Module } from '@nestjs/common'
import { BookingNotifier } from './booking-notifier.js'
import { Mailer } from './mailer.js'

@Module({
  providers: [Mailer, BookingNotifier],
  exports: [BookingNotifier],
})
export class MailModule {}
