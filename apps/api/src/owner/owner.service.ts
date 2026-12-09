import { ConflictException, Injectable, NotFoundException } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { QueryFailedError, type Repository } from 'typeorm'
import type { OwnerIdentity } from '../auth/owner-auth.guard.js'
import { PG_ERROR, pgErrorCode } from '../common/filters/database-exception.filter.js'
import { User } from '../users/user.entity.js'
import type { SaveOwnerProfileDto } from './dto/save-owner-profile.dto.js'

/** Unique constraints an owner can run into, with a message they can act on. */
const TAKEN: Record<string, string> = {
  users_slug_key: 'This address is already taken. Choose another one.',
  users_email_key: 'Another account already uses this email address.',
}

@Injectable()
export class OwnerService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  /** The owner's profile; 404 until they have finished onboarding. */
  async get(owner: OwnerIdentity): Promise<User> {
    const user = await this.users.findOneBy({ authProviderId: owner.authProviderId })
    if (!user) throw new NotFoundException('Owner profile is not set up yet')
    return user
  }

  /**
   * Creates the profile on onboarding, updates it later. The email always comes from
   * the session token, so a change of the primary email in Clerk is picked up here.
   */
  async save(owner: OwnerIdentity, dto: SaveOwnerProfileDto): Promise<User> {
    const existing = await this.users.findOneBy({ authProviderId: owner.authProviderId })
    const user = this.users.merge(
      existing ?? this.users.create({ authProviderId: owner.authProviderId }),
      { ...dto, email: owner.email },
    )
    try {
      return await this.users.save(user)
    } catch (error) {
      throw toConflict(error) ?? error
    }
  }
}

const toConflict = (error: unknown): ConflictException | undefined => {
  if (pgErrorCode(error) !== PG_ERROR.UNIQUE_VIOLATION) return undefined
  const constraint = ((error as QueryFailedError).driverError as { constraint?: string }).constraint
  const message = constraint ? TAKEN[constraint] : undefined
  return message ? new ConflictException(message) : undefined
}
