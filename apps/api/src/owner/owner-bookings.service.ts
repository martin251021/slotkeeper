import { Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type FindOptionsWhere, LessThanOrEqual, MoreThan, type Repository } from 'typeorm'
import type { OwnerIdentity } from '../auth/owner-auth.guard.js'
import { Booking } from '../bookings/booking.entity.js'
import { BookingCancellationService } from '../bookings/booking-cancellation.service.js'
import {
  type BookingScope,
  OwnerBookingDto,
  type OwnerBookingsDto,
} from './dto/owner-bookings.dto.js'
import { OwnerService } from './owner.service.js'

/** How many past bookings are returned; there is no paging yet. */
export const MAX_PAST_BOOKINGS = 50

/** The signed-in owner's bookings; the listing is shared with the demo dashboard. */
@Injectable()
export class OwnerBookingsService {
  constructor(
    private readonly owners: OwnerService,
    private readonly cancellation: BookingCancellationService,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
  ) {}

  async list(owner: OwnerIdentity, scope: BookingScope): Promise<OwnerBookingsDto> {
    const user = await this.owners.get(owner)
    const bookings = await this.findWhere({ userId: user.id }, scope)
    return { bookings: bookings.map(OwnerBookingDto.from) }
  }

  /**
   * Bookings matching `where` (always one user's). Upcoming are the bookings that have
   * not ended yet (one in progress included), soonest first. Past are the ended ones,
   * latest first. Cancelled bookings are included with their status. Entities, so that
   * the demo can map them to its own, anonymized DTO.
   */
  findWhere(
    where: FindOptionsWhere<Booking> & { userId: string },
    scope: BookingScope,
  ): Promise<Booking[]> {
    const now = new Date()
    if (scope === 'upcoming') {
      return this.bookings.find({
        where: { ...where, endsAt: MoreThan(now) },
        order: { startsAt: 'ASC', createdAt: 'ASC' },
      })
    }
    return this.bookings.find({
      where: { ...where, endsAt: LessThanOrEqual(now) },
      order: { startsAt: 'DESC', createdAt: 'DESC' },
      take: MAX_PAST_BOOKINGS,
    })
  }

  /** Cancels one of the owner's bookings; 404 for a booking that is not theirs. */
  async cancel(owner: OwnerIdentity, id: string): Promise<OwnerBookingDto> {
    const user = await this.owners.get(owner)
    const booking = await this.cancellation.cancel({ id, userId: user.id }, 'owner')
    return OwnerBookingDto.from(booking)
  }
}
