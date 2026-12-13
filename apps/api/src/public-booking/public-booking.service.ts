import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { IANAZone } from 'luxon'
import { LessThan, MoreThan, type Repository } from 'typeorm'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { Booking } from '../bookings/booking.entity.js'
import { BookingNotifier } from '../mail/booking-notifier.js'
import { calculateSlots, type SlotPolicy, type TimeRange } from '../slots/slot-calculator.js'
import { User } from '../users/user.entity.js'
import type { CreateBookingDto } from './dto/create-booking.dto.js'

/**
 * Longest range the slots endpoint accepts in one request: a month, padded by a day on
 * each side for the guest's time zone, with room to spare (six weeks, a full month grid).
 */
export const MAX_SLOT_RANGE_DAYS = 42

@Injectable()
export class PublicBookingService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(AvailabilityRule) private readonly rules: Repository<AvailabilityRule>,
    @InjectRepository(Booking) private readonly bookings: Repository<Booking>,
    private readonly notifier: BookingNotifier,
  ) {}

  async findOwner(slug: string): Promise<User> {
    const owner = await this.users.findOneBy({ slug })
    if (!owner) throw new NotFoundException(`No calendar found for "${slug}".`)
    return owner
  }

  async listSlots(slug: string, from: Date, to: Date): Promise<TimeRange[]> {
    if (from >= to) throw new BadRequestException('from must be before to')
    if (to.getTime() - from.getTime() > MAX_SLOT_RANGE_DAYS * 86_400_000) {
      throw new BadRequestException(`The range must not be longer than ${MAX_SLOT_RANGE_DAYS} days`)
    }

    const owner = await this.findOwner(slug)
    // A slot that starts just before `to` ends up to one slot length after it.
    const until = new Date(to.getTime() + owner.slotDurationMinutes * 60_000)
    const [rules, busy] = await Promise.all([
      this.rules.findBy({ userId: owner.id }),
      this.bookings.find({
        select: { startsAt: true, endsAt: true },
        where: {
          userId: owner.id,
          status: 'confirmed',
          startsAt: LessThan(until),
          endsAt: MoreThan(from),
        },
      }),
    ])

    return calculateSlots({
      rules,
      timezone: owner.timezone,
      slotDurationMinutes: owner.slotDurationMinutes,
      busy,
      from,
      to,
      now: new Date(),
      policy: policyOf(owner),
    })
  }

  /**
   * Books a slot. Only checks that the time is a slot of the owner's availability;
   * a clash with another booking is rejected by the `bookings_no_overlap`
   * constraint and turned into 409 Conflict by DatabaseExceptionFilter.
   * Once saved, the guest and the owner get an email; `confirmationEmailed` says whether
   * the guest's went out.
   */
  async book(
    slug: string,
    dto: CreateBookingDto,
  ): Promise<{ booking: Booking; confirmationEmailed: boolean }> {
    const owner = await this.findOwner(slug)
    const startsAt = new Date(dto.startsAt)

    const [slot] = calculateSlots({
      rules: await this.rules.findBy({ userId: owner.id }),
      timezone: owner.timezone,
      slotDurationMinutes: owner.slotDurationMinutes,
      busy: [],
      from: startsAt,
      to: new Date(startsAt.getTime() + 1),
      now: new Date(),
      // Rejects a time that is too soon or beyond the owner's horizon, as the slot list does.
      policy: policyOf(owner),
    })
    if (!slot) throw new BadRequestException('The requested time is not an available slot')

    const booking = this.bookings.create({
      userId: owner.id,
      guestName: dto.guestName,
      guestEmail: dto.guestEmail,
      guestTimezone: knownZone(dto.guestTimezone),
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
    })
    await this.bookings.save(booking)
    const confirmationEmailed = await this.notifier.bookingCreated(booking, owner)
    return { booking, confirmationEmailed }
  }
}

const policyOf = (owner: User): SlotPolicy => ({
  minNoticeMinutes: owner.minNoticeMinutes,
  horizonDays: owner.bookingHorizonDays,
})

/** The zone if the server knows it, otherwise null (emails then use the owner's zone). */
const knownZone = (zone: string | undefined): string | null =>
  zone && IANAZone.isValidZone(zone) ? zone : null
