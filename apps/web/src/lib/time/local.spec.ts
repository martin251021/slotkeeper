import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { dayKey, formatDay, formatRange, groupSlotsByDay } from './local'

const slot = (startsAt: string) => ({
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + 30 * 60_000).toISOString(),
})

describe('local time', () => {
  // Node reads TZ again when it changes, so these run in a fixed zone behind UTC.
  const zone = process.env.TZ
  beforeAll(() => {
    process.env.TZ = 'America/New_York'
  })
  afterAll(() => {
    // Assigning undefined would store the string "undefined", an invalid zone.
    if (zone === undefined) delete process.env.TZ
    else process.env.TZ = zone
  })

  it('keys an instant by its local day', () => {
    expect(dayKey('2026-12-01T03:00:00.000Z')).toBe('2026-11-30')
    expect(dayKey('2026-12-01T15:00:00.000Z')).toBe('2026-12-01')
  })

  describe('groupSlotsByDay', () => {
    it('groups slots by local day, not by UTC day', () => {
      const late = slot('2026-12-02T03:00:00.000Z') // 1 Dec, 22:00 local
      const morning = slot('2026-12-02T14:00:00.000Z')
      const byDay = groupSlotsByDay([slot('2026-12-01T15:00:00.000Z'), late, morning], '2026-12')
      expect([...byDay.keys()]).toEqual(['2026-12-01', '2026-12-02'])
      expect(byDay.get('2026-12-01')).toHaveLength(2)
      expect(byDay.get('2026-12-01')?.[1]).toBe(late)
    })

    it("keeps only the days of the guest's month from the padded list", () => {
      const byDay = groupSlotsByDay(
        [
          slot('2026-12-01T02:00:00.000Z'), // 30 Nov local
          slot('2026-12-15T15:00:00.000Z'),
          slot('2027-01-01T03:00:00.000Z'), // 31 Dec local
          slot('2027-01-01T15:00:00.000Z'),
        ],
        '2026-12',
      )
      expect([...byDay.keys()]).toEqual(['2026-12-15', '2026-12-31'])
    })
  })

  it('formats a day as weekday, month and day', () => {
    expect(formatDay('2026-12-14')).toBe('Monday, December 14')
  })

  it('formats a range in local time', () => {
    expect(formatRange('2026-12-14T15:00:00.000Z', '2026-12-14T15:30:00.000Z')).toBe(
      'Monday, December 14, 10:00–10:30',
    )
  })
})
