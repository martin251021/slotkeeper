import { Module } from '@nestjs/common'
import { TypeOrmModule } from '@nestjs/typeorm'
import { OwnerModule } from '../owner/owner.module.js'
import { User } from '../users/user.entity.js'
import { DemoController } from './demo.controller.js'
import { DemoOwnerService } from './demo-owner.service.js'
import { DemoResetService } from './demo-reset.service.js'

@Module({
  imports: [TypeOrmModule.forFeature([User]), OwnerModule],
  controllers: [DemoController],
  providers: [DemoResetService, DemoOwnerService],
})
export class DemoModule {}
