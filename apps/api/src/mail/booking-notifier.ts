import { Injectable } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { Booking } from '../bookings/booking.entity.js'
import type { EnvironmentVariables } from '../config/env.validation.js'
import { DEMO_USER } from '../demo/demo-data.js'
import type { User } from '../users/user.entity.js'
import {
  type BookingEmailContext,
  bookingConfirmedEmail,
  cancelledByGuestEmail,
  cancelledByOwnerEmail,
  guestCancellationReceiptEmail,
  newBookingEmail,
  ownerCancellationReceiptEmail,
} from './booking-emails.js'
import { Mailer } from './mailer.js'

/**
 * Tells both sides of a booking what happened to it, by email.
 *
 * Nothing is sent for the demo calendar: anyone can book there with a stranger's address,
 * and the API would then send email to that stranger from our domain.
 */
@Injectable()
export class BookingNotifier {
  private readonly webUrl: string

  constructor(
    private readonly mailer: Mailer,
    config: ConfigService<EnvironmentVariables, true>,
  ) {
    this.webUrl = config.get('WEB_URL', { infer: true }) ?? ''
  }

  /**
   * A guest booked: a confirmation with the cancel link to the guest, a notice to the owner.
   * Returns whether the guest's confirmation was sent.
   */
  async bookingCreated(booking: Booking, owner: User): Promise<boolean> {
    if (!this.notifies(owner)) return false
    const context = this.context(booking, owner)
    const [confirmed] = await Promise.all([
      this.mailer.send(bookingConfirmedEmail(context)),
      this.mailer.send(newBookingEmail(context)),
    ])
    return confirmed
  }

  /**
   * A booking was cancelled: tells the other side, and sends the side that cancelled a receipt.
   * Both carry a calendar cancel, so the event leaves both calendars.
   */
  async bookingCancelled(booking: Booking, owner: User): Promise<void> {
    if (!this.notifies(owner)) return
    const context = this.context(booking, owner)
    const emails =
      booking.cancelledBy === 'guest'
        ? [cancelledByGuestEmail(context), guestCancellationReceiptEmail(context)]
        : [cancelledByOwnerEmail(context), ownerCancellationReceiptEmail(context)]
    await Promise.all(emails.map((email) => this.mailer.send(email)))
  }

  private notifies(owner: User): boolean {
    return owner.slug !== DEMO_USER.slug
  }

  private context(booking: Booking, owner: User): BookingEmailContext {
    return { booking, owner, webUrl: this.webUrl }
  }
}
