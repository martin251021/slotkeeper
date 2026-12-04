import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OwnerAuthGuard } from '../auth/owner-auth.guard.js'
import { User } from '../users/user.entity.js'
import { MeController } from './me.controller.js'
import { OwnerService } from './owner.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [MeController],
  providers: [OwnerService, OwnerAuthGuard],
})
export class OwnerModule {}
