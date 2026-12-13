import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OwnerAuthGuard } from '../auth/owner-auth.guard.js'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking } from '../bookings/booking.entity.js'
import { BookingsModule } from '../bookings/bookings.module.js'
import { User } from '../users/user.entity.js'
import { AvailabilityController } from './availability.controller.js'
import { BookingRulesController } from './booking-rules.controller.js'
import { BookingsController } from './bookings.controller.js'
import { MeController } from './me.controller.js'
import { OwnerService } from './owner.service.js'
import { OwnerAvailabilityService } from './owner-availability.service.js'
import { OwnerBookingsService } from './owner-bookings.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([User, AvailabilityRule, Booking]), BookingsModule],
  controllers: [MeController, AvailabilityController, BookingRulesController, BookingsController],
  providers: [OwnerService, OwnerAvailabilityService, OwnerBookingsService, OwnerAuthGuard],
  // The demo dashboard reads the demo owner's data through the same queries.
  exports: [OwnerAvailabilityService, OwnerBookingsService],
})
export class OwnerModule {}
