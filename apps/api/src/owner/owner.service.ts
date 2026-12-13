import { ConflictException, Injectable, Logger, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, type Repository } from 'typeorm'
import type { OwnerIdentity } from '../auth/owner-auth.guard.js'
import { PG_ERROR, pgErrorCode } from '../common/filters/database-exception.filter.js'
import { User } from '../users/user.entity.js'
import type { BookingRulesDto } from './dto/booking-rules.dto.js'
import type { SaveOwnerProfileDto } from './dto/save-owner-profile.dto.js'

/** Unique constraints an owner can run into, with a message they can act on. */
const TAKEN: Record<string, string> = {
  users_slug_key: 'This address is already taken. Choose another one.',
  users_email_key: 'Another account already uses this email address.',
}

@Injectable()
export class OwnerService {
  private readonly logger = new Logger(OwnerService.name)

  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  /**
   * The owner's profile; 404 until they create it in the first onboarding step. Every owner route reads
   * it, so a primary email changed in Clerk is stored here on the owner's next request,
   * and booking emails go to the new address.
   */
  async get(owner: OwnerIdentity): Promise<User> {
    const user = await this.users.findOneBy({ authProviderId: owner.authProviderId })
    if (!user) throw new NotFoundException('Owner profile is not set up yet')
    if (user.email !== owner.email) await this.syncEmail(user, owner.email)
    return user
  }

  /**
   * Creates the profile on onboarding, updates it later. The email always comes from
   * the session token, so a change of the primary email in Clerk is picked up here.
   * Only the profile's columns are written: saving the whole loaded user could write back
   * a stale `onboardedAt` that a concurrent save of the hours has just set.
   */
  async save(owner: OwnerIdentity, dto: SaveOwnerProfileDto): Promise<User> {
    const { authProviderId } = owner
    const locationKind = dto.locationKind ?? null
    // Details without a kind mean nothing; both are stored or neither (`users_location`).
    const locationDetails = locationKind ? (dto.locationDetails ?? null) : null
    const profile = { ...dto, locationKind, locationDetails, email: owner.email }
    try {
      const updated = await this.users.update({ authProviderId }, profile)
      if (!updated.affected) await this.users.insert({ ...profile, authProviderId })
    } catch (error) {
      throw toConflict(error) ?? error
    }
    return this.users.findOneByOrFail({ authProviderId })
  }

  /** Updates only the booking rules; 404 without a profile, as on every other owner route. */
  async saveBookingRules(owner: OwnerIdentity, dto: BookingRulesDto): Promise<User> {
    const user = await this.get(owner)
    const { bookingHorizonDays, minNoticeMinutes } = dto
    await this.users.update({ id: user.id }, { bookingHorizonDays, minNoticeMinutes })
    return Object.assign(user, { bookingHorizonDays, minNoticeMinutes })
  }

  /**
   * Stores the email from the session token. Clerk does not give one address to two users,
   * so a conflict means stale data in our table: the owner keeps the old email and can
   * still use the app, and the log says which profile to look at (without the address).
   */
  private async syncEmail(user: User, email: string): Promise<void> {
    try {
      await this.users.update({ id: user.id }, { email })
      user.email = email
    } catch (error) {
      if (pgErrorCode(error) !== PG_ERROR.UNIQUE_VIOLATION) throw error
      this.logger.warn(`Email of owner ${user.id} not synced: another owner uses it`)
    }
  }
}

const toConflict = (error: unknown): ConflictException | undefined => {
  if (pgErrorCode(error) !== PG_ERROR.UNIQUE_VIOLATION) return undefined
  const constraint = ((error as QueryFailedError).driverError as { constraint?: string }).constraint
  const message = constraint ? TAKEN[constraint] : undefined
  return message ? new ConflictException(message) : undefined
}
