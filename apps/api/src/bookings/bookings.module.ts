import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { MailModule } from '../mail/mail.module.js'
import { Booking } from './booking.entity.js'
import { BookingCancellationService } from './booking-cancellation.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([Booking]), MailModule],
  providers: [BookingCancellationService],
  exports: [BookingCancellationService],
})
export class BookingsModule {}
