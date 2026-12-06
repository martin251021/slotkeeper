import { Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import type { Repository } from 'typeorm'
import type { BookingScope } from '../owner/dto/owner-bookings.dto.js'
import { OwnerProfileDto } from '../owner/dto/owner-profile.dto.js'
import type { WeeklyAvailabilityDto } from '../owner/dto/weekly-availability.dto.js'
import { OwnerAvailabilityService } from '../owner/owner-availability.service.js'
import { OwnerBookingsService } from '../owner/owner-bookings.service.js'
import { User } from '../users/user.entity.js'
import { DEMO_USER } from './demo-data.js'
import { DemoBookingDto, type DemoBookingsDto } from './dto/demo-bookings.dto.js'

/**
 * The owner area of the demo owner, for visitors who have not signed in. Read-only,
 * through the same queries as the owner's own endpoints.
 *
 * Privacy: visitors book on the demo page with their real names and emails, so only
 * the seeded sample bookings (`isSample`) are returned in full. Visitors' bookings are
 * anonymized here, before they leave the API (`DemoBookingDto.from`).
 */
@Injectable()
export class DemoOwnerService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly bookings: OwnerBookingsService,
    private readonly availability: OwnerAvailabilityService,
  ) {}

  async profile(): Promise<OwnerProfileDto> {
    return OwnerProfileDto.from(await this.owner())
  }

  async listBookings(scope: BookingScope): Promise<DemoBookingsDto> {
    const owner = await this.owner()
    const bookings = await this.bookings.findWhere({ userId: owner.id }, scope)
    return { bookings: bookings.map(DemoBookingDto.from) }
  }

  async weeklyAvailability(): Promise<WeeklyAvailabilityDto> {
    return this.availability.read((await this.owner()).id)
  }

  private async owner(): Promise<User> {
    const owner = await this.users.findOneBy({ slug: DEMO_USER.slug })
    if (!owner) throw new NotFoundException('The demo is not set up')
    return owner
  }
}
