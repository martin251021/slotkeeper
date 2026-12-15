import { describe, expect, it } from 'vitest'
import { dayProblem, formatWallTime, SUGGESTED_SCHEDULE, summarizeSchedule } from './schedule'

describe('formatWallTime', () => {
  it('drops the leading zero of the hour only', () => {
    expect(formatWallTime('09:00')).toBe('9:00')
    expect(formatWallTime('00:15')).toBe('0:15')
    expect(formatWallTime('10:30')).toBe('10:30')
    expect(formatWallTime('24:00')).toBe('24:00')
  })
})

describe('dayProblem', () => {
  it('accepts an empty day, separate windows and windows that only touch', () => {
    expect(dayProblem([])).toBeUndefined()
    expect(
      dayProblem([
        { startTime: '09:00', endTime: '12:00' },
        { startTime: '13:00', endTime: '17:00' },
      ]),
    ).toBeUndefined()
    expect(
      dayProblem([
        { startTime: '09:00', endTime: '12:00' },
        { startTime: '12:00', endTime: '24:00' },
      ]),
    ).toBeUndefined()
  })

  it('reports a window that does not start before it ends', () => {
    expect(dayProblem([{ startTime: '10:00', endTime: '10:00' }])).toBe(
      '10:00–10:00: the start must be before the end',
    )
    expect(dayProblem([{ startTime: '17:00', endTime: '09:00' }])).toBe(
      '17:00–9:00: the start must be before the end',
    )
  })

  it('reports overlapping windows in time order, whatever order they come in', () => {
    expect(
      dayProblem([
        { startTime: '13:00', endTime: '17:00' },
        { startTime: '09:00', endTime: '14:00' },
      ]),
    ).toBe('9:00–14:00 and 13:00–17:00 overlap')
  })
})

describe('summarizeSchedule', () => {
  it('joins days with the same hours into one line', () => {
    expect(summarizeSchedule(SUGGESTED_SCHEDULE)).toEqual(['Mon–Fri 9:00–17:00'])
  })

  it('starts a new line when the hours change and leaves out days without hours', () => {
    expect(
      summarizeSchedule([
        ...[1, 2, 3].map((weekday) => ({ weekday, startTime: '09:00', endTime: '17:00' })),
        { weekday: 4, startTime: '09:00', endTime: '12:00' },
        { weekday: 4, startTime: '13:00', endTime: '17:00' },
        { weekday: 6, startTime: '10:00', endTime: '14:00' },
      ]),
    ).toEqual(['Mon–Wed 9:00–17:00', 'Thu 9:00–12:00, 13:00–17:00', 'Sat 10:00–14:00'])
  })

  it('names a single day once and includes Sunday', () => {
    expect(summarizeSchedule([{ weekday: 7, startTime: '10:00', endTime: '12:00' }])).toEqual([
      'Sun 10:00–12:00',
    ])
  })

  it('returns no lines for an empty schedule', () => {
    expect(summarizeSchedule([])).toEqual([])
  })
})
