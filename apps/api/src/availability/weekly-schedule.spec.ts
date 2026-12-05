import { findScheduleProblem, MAX_WINDOWS_PER_DAY, toMinutes } from './weekly-schedule.js'

const mon = (startTime: string, endTime: string) => ({ weekday: 1, startTime, endTime })

describe('findScheduleProblem', () => {
  it('accepts an empty schedule and separate or touching windows', () => {
    expect(findScheduleProblem([])).toBeUndefined()
    expect(
      findScheduleProblem([mon('13:00', '17:00'), mon('09:00', '12:00'), mon('12:00', '13:00')]),
    ).toBeUndefined()
  })

  it('accepts a window until midnight', () => {
    expect(findScheduleProblem([mon('22:00', '24:00')])).toBeUndefined()
  })

  it('rejects a window that does not start before it ends', () => {
    expect(findScheduleProblem([mon('12:00', '09:00')])).toBe(
      'Monday 12:00–09:00: the start must be before the end',
    )
    expect(findScheduleProblem([mon('09:00', '09:00')])).toMatch(/start must be before/)
  })

  it('rejects overlapping windows on the same day, in any order', () => {
    expect(findScheduleProblem([mon('11:00', '14:00'), mon('09:00', '12:00')])).toBe(
      'Monday: 09:00–12:00 and 11:00–14:00 overlap',
    )
    expect(findScheduleProblem([mon('09:00', '17:00'), mon('10:00', '11:00')])).toMatch(/overlap/)
  })

  it('allows the same hours on different days', () => {
    expect(
      findScheduleProblem([
        mon('09:00', '12:00'),
        { weekday: 2, startTime: '09:00', endTime: '12:00' },
      ]),
    ).toBeUndefined()
  })

  it(`allows at most ${MAX_WINDOWS_PER_DAY} windows a day`, () => {
    const windows = Array.from({ length: MAX_WINDOWS_PER_DAY + 1 }, (_, i) =>
      mon(`${String(8 + i).padStart(2, '0')}:00`, `${String(8 + i).padStart(2, '0')}:30`),
    )
    expect(findScheduleProblem(windows.slice(0, -1))).toBeUndefined()
    expect(findScheduleProblem(windows)).toMatch(/at most/)
  })
})

describe('toMinutes', () => {
  it('reads HH:MM and the HH:MM:SS of Postgres', () => {
    expect(toMinutes('09:30')).toBe(570)
    expect(toMinutes('24:00:00')).toBe(1440)
  })
})
