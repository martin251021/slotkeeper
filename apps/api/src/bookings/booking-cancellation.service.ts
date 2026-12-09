import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { type FindOptionsWhere, MoreThan, type Repository } from 'typeorm'
import { BookingNotifier } from '../mail/booking-notifier.js'
import { Booking, type CancelledBy } from './booking.entity.js'

/** Which booking: the owner's by id, or the guest's by their cancel token. */
export type BookingRef = { id: string; userId: string } | { cancelToken: string }

/**
 * Cancelling a booking, for the owner and the guest alike. Every cancellation goes through
 * here, so this is the one place that notifies the other side.
 */
@Injectable()
export class BookingCancellationService {
  constructor(
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    private readonly notifier: BookingNotifier,
  ) {}

  /**
   * Cancels a confirmed booking that has not started yet, and returns it with the owner.
   * Cancelling a cancelled booking again changes nothing and returns it as it is.
   * Once the booking is cancelled, `bookings_no_overlap` no longer covers it, so the slot
   * is free again, and the side that did not cancel gets an email.
   */
  async cancel(ref: BookingRef, by: CancelledBy): Promise<Booking> {
    const now = new Date()
    // One conditional UPDATE: of two concurrent cancellations only one changes the row.
    const { affected } = await this.bookings.update(
      { ...ref, status: 'confirmed', startsAt: MoreThan(now) } as FindOptionsWhere<Booking>,
      { status: 'cancelled', cancelledAt: now, cancelledBy: by },
    )

    const booking = await this.find(ref)
    if (booking.status !== 'cancelled') {
      throw new ConflictException('This booking has already started and cannot be cancelled.')
    }
    // Only the request that cancelled it notifies; a repeated cancel changes nothing.
    if (affected) await this.notifier.bookingCancelled(booking, booking.user)
    return booking
  }

  /** The booking with its owner; 404 when it does not exist or is someone else's. */
  async find(ref: BookingRef): Promise<Booking> {
    const booking = await this.bookings.findOne({ where: ref, relations: { user: true } })
    if (!booking) throw new NotFoundException('Booking not found')
    return booking
  }
}
