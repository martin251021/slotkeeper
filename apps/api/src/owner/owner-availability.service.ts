import { BadRequestException, Injectable } from '@nestjs/common'
import { InjectRepository } from '@nestjs/typeorm'
import { DataSource, type Repository } from 'typeorm'
import type { OwnerIdentity } from '../auth/owner-auth.guard.js'
import { AvailabilityRule } from '../availability/availability-rule.entity.js'
import { findScheduleProblem } from '../availability/weekly-schedule.js'
import { User } from '../users/user.entity.js'
import type { WeeklyAvailabilityDto } from './dto/weekly-availability.dto.js'
import { OwnerService } from './owner.service.js'

/** The signed-in owner's weekly schedule; `read` is shared with the demo dashboard. */
@Injectable()
export class OwnerAvailabilityService {
  constructor(
    private readonly owners: OwnerService,
    private readonly dataSource: DataSource,
    @InjectRepository(AvailabilityRule) private readonly rules: Repository<AvailabilityRule>,
  ) {}

  async get(owner: OwnerIdentity): Promise<WeeklyAvailabilityDto> {
    const user = await this.owners.get(owner)
    return this.read(user.id)
  }

  /**
   * Replaces the whole schedule. Bookings stay as they are, also those that the new
   * schedule no longer covers; the owner decides about them. The first save finishes
   * onboarding and must have at least one window; later an empty week is fine (a vacation).
   */
  async replace(owner: OwnerIdentity, dto: WeeklyAvailabilityDto): Promise<WeeklyAvailabilityDto> {
    const problem = findScheduleProblem(dto.rules)
    if (problem) throw new BadRequestException(problem)

    const user = await this.owners.get(owner)
    await this.dataSource.transaction(async (manager) => {
      // Locking the owner makes concurrent saves run one after the other; otherwise both
      // could delete first and then both insert, mixing two schedules.
      const locked = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id = :id', { id: user.id })
        .getOneOrFail()
      if (!locked.onboardedAt) {
        if (dto.rules.length === 0) {
          throw new BadRequestException('Add at least one time window to finish onboarding')
        }
        await manager.update(User, { id: user.id }, { onboardedAt: () => 'now()' })
      }
      await manager.delete(AvailabilityRule, { userId: user.id })
      if (dto.rules.length > 0) {
        await manager.insert(
          AvailabilityRule,
          dto.rules.map((rule) => ({ ...rule, userId: user.id })),
        )
      }
    })
    return this.read(user.id)
  }

  /** The saved schedule of a user, sorted by day and start. */
  async read(userId: string): Promise<WeeklyAvailabilityDto> {
    const rules = await this.rules.find({
      where: { userId },
      order: { weekday: 'ASC', startTime: 'ASC' },
    })
    return { rules: rules.map(toWindow) }
  }
}

/** Postgres `time` comes back as "HH:MM:SS"; the API speaks "HH:MM". */
const toWindow = (rule: AvailabilityRule) => {
  return {
    weekday: rule.weekday,
    startTime: rule.startTime.slice(0, 5),
    endTime: rule.endTime.slice(0, 5),
  }
}
