import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking } from '../bookings/booking.entity.js'
import { BookingsModule } from '../bookings/bookings.module.js'
import { MailModule } from '../mail/mail.module.js'
import { User } from '../users/user.entity.js'
import { GuestBookingController } from './guest-booking.controller.js'
import { PublicBookingController } from './public-booking.controller.js'
import { PublicBookingService } from './public-booking.service.js'

@Module({
  imports: [
    TypeOrmModule.forFeature([User, AvailabilityRule, Booking]),
    BookingsModule,
    MailModule,
  ],
  controllers: [PublicBookingController, GuestBookingController],
  providers: [PublicBookingService],
})
export class PublicBookingModule {}
