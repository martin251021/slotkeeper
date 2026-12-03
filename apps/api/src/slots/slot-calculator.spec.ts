import { DateTime } from 'luxon';
import {
  calculateSlots,
  type SlotQuery,
  type TimeRange,
  type WeeklyRule,
} from './slot-calculator.js';

const ZONE = 'Europe/Bratislava';
const MONDAY = 1;
const SUNDAY = 7;

/** No notice and a long horizon, so tests about other rules are not affected by them. */
const OPEN_POLICY = { minNoticeMinutes: 0, horizonDays: 365 };

function rule(weekday: number, startTime: string, endTime: string): WeeklyRule {
  return { weekday, startTime, endTime };
}

function range(startsAt: string, endsAt: string): TimeRange {
  return { startsAt: new Date(startsAt), endsAt: new Date(endsAt) };
}

/** Slots of a single day (local date in ZONE), as UTC ISO start times. */
function slotsOn(date: string, overrides: Partial<SlotQuery> = {}): string[] {
  const day = DateTime.fromISO(date, { zone: ZONE });
  return calculateSlots({
    rules: [rule(MONDAY, '09:00:00', '12:00:00')],
    timezone: ZONE,
    slotDurationMinutes: 30,
    busy: [],
    from: day.toJSDate(),
    to: day.plus({ days: 1 }).toJSDate(),
    now: new Date('2026-01-01T00:00:00Z'),
    policy: OPEN_POLICY,
    ...overrides,
  }).map((slot) => slot.startsAt.toISOString());
}

describe('calculateSlots', () => {
  describe('grid', () => {
    it('splits a rule into consecutive slots of the configured length', () => {
      // 2026-01-05 is a Monday; Bratislava is UTC+1 in winter.
      expect(slotsOn('2026-01-05')).toEqual([
        '2026-01-05T08:00:00.000Z',
        '2026-01-05T08:30:00.000Z',
        '2026-01-05T09:00:00.000Z',
        '2026-01-05T09:30:00.000Z',
        '2026-01-05T10:00:00.000Z',
        '2026-01-05T10:30:00.000Z',
      ]);
    });

    it('uses the summer offset for the same local times in summer', () => {
      // 2026-07-06 is a Monday; Bratislava is UTC+2 in summer.
      expect(slotsOn('2026-07-06')[0]).toBe('2026-07-06T07:00:00.000Z');
    });

    it('sets each slot end to start + duration', () => {
      const [first] = calculateSlots({
        rules: [rule(MONDAY, '09:00', '12:00')],
        timezone: ZONE,
        slotDurationMinutes: 45,
        busy: [],
        from: new Date('2026-01-05T00:00:00Z'),
        to: new Date('2026-01-06T00:00:00Z'),
        now: new Date('2026-01-01T00:00:00Z'),
        policy: OPEN_POLICY,
      });
      expect(first).toEqual(range('2026-01-05T08:00:00Z', '2026-01-05T08:45:00Z'));
    });

    it('drops a trailing slot that would end after the rule', () => {
      const slots = slotsOn('2026-01-05', { rules: [rule(MONDAY, '09:00', '10:45')] });
      expect(slots).toEqual([
        '2026-01-05T08:00:00.000Z',
        '2026-01-05T08:30:00.000Z',
        '2026-01-05T09:00:00.000Z',
      ]);
    });

    it('combines several rules of a day and ignores other weekdays', () => {
      const slots = slotsOn('2026-01-05', {
        rules: [
          rule(MONDAY, '13:00', '14:00'),
          rule(MONDAY, '09:00', '10:00'),
          rule(MONDAY + 1, '09:00', '17:00'),
        ],
      });
      expect(slots).toEqual([
        '2026-01-05T08:00:00.000Z',
        '2026-01-05T08:30:00.000Z',
        '2026-01-05T12:00:00.000Z',
        '2026-01-05T12:30:00.000Z',
      ]);
    });

    it('accepts 24:00 as the end of the day', () => {
      const slots = slotsOn('2026-01-05', {
        rules: [rule(MONDAY, '22:00:00', '24:00:00')],
        slotDurationMinutes: 60,
      });
      expect(slots).toEqual(['2026-01-05T21:00:00.000Z', '2026-01-05T22:00:00.000Z']);
    });

    it('offers a slot only once when rules overlap', () => {
      const slots = slotsOn('2026-01-05', {
        rules: [rule(MONDAY, '09:00', '10:30'), rule(MONDAY, '10:00', '11:00')],
      });
      expect(slots).toEqual([
        '2026-01-05T08:00:00.000Z',
        '2026-01-05T08:30:00.000Z',
        '2026-01-05T09:00:00.000Z',
        '2026-01-05T09:30:00.000Z',
      ]);
    });
  });

  describe('existing bookings', () => {
    it('removes every slot that overlaps a booking', () => {
      const slots = slotsOn('2026-01-05', {
        busy: [range('2026-01-05T08:15:00Z', '2026-01-05T08:45:00Z')],
      });
      expect(slots).not.toContain('2026-01-05T08:00:00.000Z');
      expect(slots).not.toContain('2026-01-05T08:30:00.000Z');
      expect(slots).toContain('2026-01-05T09:00:00.000Z');
    });

    it('keeps slots that only touch a booking', () => {
      const slots = slotsOn('2026-01-05', {
        busy: [range('2026-01-05T08:30:00Z', '2026-01-05T09:00:00Z')],
      });
      expect(slots).toContain('2026-01-05T08:00:00.000Z');
      expect(slots).not.toContain('2026-01-05T08:30:00.000Z');
      expect(slots).toContain('2026-01-05T09:00:00.000Z');
    });
  });

  describe('booking window', () => {
    it('requires the minimum notice before a slot starts', () => {
      const slots = slotsOn('2026-01-05', {
        now: new Date('2026-01-05T07:00:00Z'), // 08:00 local
        policy: { minNoticeMinutes: 120, horizonDays: 14 },
      });
      // Earliest bookable start is 10:00 local = 09:00Z.
      expect(slots[0]).toBe('2026-01-05T09:00:00.000Z');
    });

    it('offers nothing beyond the horizon', () => {
      const slots = calculateSlots({
        rules: [1, 2, 3, 4, 5, 6, 7].map((day) => rule(day, '09:00', '10:00')),
        timezone: ZONE,
        slotDurationMinutes: 60,
        busy: [],
        from: new Date('2026-01-01T00:00:00Z'),
        to: new Date('2026-03-01T00:00:00Z'),
        now: new Date('2026-01-05T08:00:00Z'), // exactly at Monday's 09:00 slot
        policy: { minNoticeMinutes: 0, horizonDays: 14 },
      });
      expect(slots).toHaveLength(14);
      expect(slots.at(0)?.startsAt.toISOString()).toBe('2026-01-05T08:00:00.000Z');
      // A slot that starts exactly at now + horizon is outside.
      expect(slots.at(-1)?.startsAt.toISOString()).toBe('2026-01-18T08:00:00.000Z');
    });

    it('returns only slots that start within the requested range', () => {
      const slots = slotsOn('2026-01-05', {
        from: new Date('2026-01-05T08:30:00Z'),
        to: new Date('2026-01-05T09:30:00Z'),
      });
      expect(slots).toEqual(['2026-01-05T08:30:00.000Z', '2026-01-05T09:00:00.000Z']);
    });

    it('returns nothing when the range lies in the past', () => {
      const slots = slotsOn('2026-01-05', { now: new Date('2026-02-01T00:00:00Z') });
      expect(slots).toEqual([]);
    });
  });

  describe('daylight saving time', () => {
    it('skips local times that do not exist when clocks go forward', () => {
      // 2026-03-29 (Sunday): 02:00 local jumps to 03:00.
      const slots = slotsOn('2026-03-29', { rules: [rule(SUNDAY, '01:00', '04:00')] });
      expect(slots).toEqual([
        '2026-03-29T00:00:00.000Z', // 01:00 +01:00
        '2026-03-29T00:30:00.000Z', // 01:30 +01:00
        '2026-03-29T01:00:00.000Z', // 03:00 +02:00
        '2026-03-29T01:30:00.000Z', // 03:30 +02:00
      ]);
    });

    it('offers a repeated local time once when clocks go back', () => {
      // 2026-10-25 (Sunday): 03:00 local goes back to 02:00.
      const slots = calculateSlots({
        rules: [rule(SUNDAY, '01:00', '04:00')],
        timezone: ZONE,
        slotDurationMinutes: 30,
        busy: [],
        from: new Date('2026-10-24T00:00:00Z'),
        to: new Date('2026-10-26T00:00:00Z'),
        now: new Date('2026-01-01T00:00:00Z'),
        policy: OPEN_POLICY,
      });
      const localTimes = slots.map((slot) =>
        DateTime.fromJSDate(slot.startsAt, { zone: ZONE }).toFormat('HH:mm'),
      );
      expect(localTimes).toEqual(['01:00', '01:30', '02:00', '02:30', '03:00', '03:30']);
      // The repeated 02:00 is the second occurrence, in winter time (+01:00).
      expect(slots[2].startsAt.toISOString()).toBe('2026-10-25T01:00:00.000Z');
      for (let i = 1; i < slots.length; i++) {
        expect(slots[i].startsAt.getTime()).toBeGreaterThanOrEqual(slots[i - 1].endsAt.getTime());
      }
    });

    it('keeps business hours on local time on the day after the change', () => {
      // 2026-03-30 (Monday) is the first weekday in summer time.
      expect(slotsOn('2026-03-30')[0]).toBe('2026-03-30T07:00:00.000Z');
    });
  });

  describe('invalid input', () => {
    it('rejects an unknown time zone', () => {
      expect(() => slotsOn('2026-01-05', { timezone: 'Mars/Olympus' })).toThrow(RangeError);
    });

    it('rejects a non-positive slot duration', () => {
      expect(() => slotsOn('2026-01-05', { slotDurationMinutes: 0 })).toThrow(RangeError);
    });
  });
});
