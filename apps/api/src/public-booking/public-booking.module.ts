import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking } from '../bookings/booking.entity.js'
import { User } from '../users/user.entity.js'
import { PublicBookingController } from './public-booking.controller.js'
import { PublicBookingService } from './public-booking.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([User, AvailabilityRule, Booking])],
  controllers: [PublicBookingController],
  providers: [PublicBookingService],
})
export class PublicBookingModule {}
