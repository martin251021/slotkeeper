import { DateTime } from 'luxon'

/** A weekly availability rule in the owner's local time. */
export interface WeeklyRule {
  /** ISO weekday: 1 = Monday … 7 = Sunday. */
  weekday: number
  /** Local wall-clock time, "HH:MM" or "HH:MM:SS" (Postgres `time`). */
  startTime: string
  endTime: string
}

/** A time range as absolute instants. Ranges are half-open: [startsAt, endsAt). */
export interface TimeRange {
  startsAt: Date
  endsAt: Date
}

export interface SlotPolicy {
  /** How long before its start a slot can still be booked. */
  minNoticeMinutes: number
  /** How far ahead slots are offered, counted from now. */
  horizonDays: number
}

export const DEFAULT_SLOT_POLICY: SlotPolicy = {
  minNoticeMinutes: 120,
  horizonDays: 14,
}

export interface SlotQuery {
  rules: WeeklyRule[]
  /** Owner's IANA time zone; the rules are in this zone. */
  timezone: string
  slotDurationMinutes: number
  /** Ranges that are already taken (confirmed bookings). */
  busy: TimeRange[]
  /** Requested window; only slots that start within [from, to) are returned. */
  from: Date
  to: Date
  now: Date
  policy?: SlotPolicy
}

/**
 * Lists the free slots of one owner, sorted by start time.
 *
 * Slots start at the rule's start time and follow each other every
 * `slotDurationMinutes` of local wall-clock time, so a 9:00–12:00 rule with
 * 30-minute slots offers 9:00, 9:30 … 11:30 on any date. On days when the
 * clocks change, local times that do not exist are skipped, and a local time
 * that occurs twice is offered once.
 */
export const calculateSlots = (query: SlotQuery): TimeRange[] => {
  const { rules, timezone, slotDurationMinutes, busy, now } = query
  const policy = query.policy ?? DEFAULT_SLOT_POLICY

  if (!Number.isInteger(slotDurationMinutes) || slotDurationMinutes <= 0) {
    throw new RangeError(`Invalid slot duration: ${slotDurationMinutes}`)
  }
  if (!DateTime.now().setZone(timezone).isValid) {
    throw new RangeError(`Invalid time zone: ${timezone}`)
  }

  const earliest = Math.max(query.from.getTime(), now.getTime() + policy.minNoticeMinutes * 60_000)
  const latest = Math.min(query.to.getTime(), now.getTime() + policy.horizonDays * 86_400_000)
  if (earliest >= latest) return []

  const slots = new Map<number, TimeRange>()
  let day = DateTime.fromMillis(earliest, { zone: timezone }).startOf('day')
  const lastDay = DateTime.fromMillis(latest, { zone: timezone }).startOf('day')

  while (day <= lastDay) {
    for (const rule of windowsFor(rules, day)) {
      const wallEnd = wallClock(day, rule.endTime)
      const ruleEnd = toInstant(wallEnd, timezone).toMillis()

      // Step through local wall-clock times; DST changes do not shift the grid.
      for (
        let wall = wallClock(day, rule.startTime);
        wall < wallEnd;
        wall = wall.plus({ minutes: slotDurationMinutes })
      ) {
        const local = toInstant(wall, timezone)
        // A time inside a spring-forward gap does not exist; Luxon would move it forward.
        if (local.hour !== wall.hour || local.minute !== wall.minute) continue

        const start = local.toMillis()
        const end = start + slotDurationMinutes * 60_000
        if (end > ruleEnd) break

        if (start >= earliest && start < latest && !overlapsAny(start, end, busy)) {
          slots.set(start, { startsAt: new Date(start), endsAt: new Date(end) })
        }
      }
    }
    day = day.plus({ days: 1 })
  }

  return [...slots.values()].sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime())
}

/**
 * The availability windows of one local day. Only the weekly rules today; date-specific
 * exceptions (a day off, different hours) would take precedence here.
 */
const windowsFor = (rules: WeeklyRule[], day: DateTime): WeeklyRule[] => {
  return rules.filter((rule) => rule.weekday === day.weekday)
}

/** A local date and time with no zone attached (stored as UTC so arithmetic ignores DST). */
const wallClock = (day: DateTime, time: string): DateTime => {
  const [hour, minute, second = 0] = time.split(':').map(Number)
  return DateTime.fromObject(
    { year: day.year, month: day.month, day: day.day, hour, minute, second },
    { zone: 'UTC' },
  )
}

/** The instant at which the owner's clock shows this wall-clock time. */
const toInstant = (wall: DateTime, timezone: string): DateTime => {
  return DateTime.fromObject(
    {
      year: wall.year,
      month: wall.month,
      day: wall.day,
      hour: wall.hour,
      minute: wall.minute,
      second: wall.second,
    },
    { zone: timezone },
  )
}

const overlapsAny = (start: number, end: number, busy: TimeRange[]): boolean => {
  return busy.some((b) => start < b.endsAt.getTime() && b.startsAt.getTime() < end)
}
