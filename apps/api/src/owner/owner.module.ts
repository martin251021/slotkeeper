import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OwnerAuthGuard } from '../auth/owner-auth.guard.js'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { User } from '../users/user.entity.js'
import { AvailabilityController } from './availability.controller.js'
import { MeController } from './me.controller.js'
import { OwnerService } from './owner.service.js'
import { OwnerAvailabilityService } from './owner-availability.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([User, AvailabilityRule])],
  controllers: [MeController, AvailabilityController],
  providers: [OwnerService, OwnerAvailabilityService, OwnerAuthGuard],
})
export class OwnerModule {}
