import { describe, expect, it } from 'vitest'
import { copyMondayToWeekdays, nextWindow, sameWeek, toRules, toWeek, type Week } from './week'

const nineToFive = { startTime: '09:00', endTime: '17:00' }
const morning = { startTime: '09:00', endTime: '12:00' }
const afternoon = { startTime: '13:00', endTime: '17:00' }

describe('toWeek and toRules', () => {
  it('puts each rule on its weekday, Monday first', () => {
    const week = toWeek([
      { weekday: 1, ...morning },
      { weekday: 7, ...afternoon },
      { weekday: 1, ...afternoon },
    ])
    expect(week).toEqual([[morning, afternoon], [], [], [], [], [], [afternoon]])
  })

  it('turns a week back into the same rules', () => {
    const rules = [
      { weekday: 1, ...morning },
      { weekday: 1, ...afternoon },
      { weekday: 3, ...nineToFive },
    ]
    expect(toRules(toWeek(rules))).toEqual(rules)
  })
})

describe('sameWeek', () => {
  const empty = (): Week => [[], [], [], [], [], [], []]

  it('ignores the order of a day’s windows', () => {
    const a = empty()
    const b = empty()
    a[0] = [morning, afternoon]
    b[0] = [afternoon, morning]
    expect(sameWeek(a, b)).toBe(true)
  })

  it('tells apart the same hours on another day', () => {
    const a = empty()
    const b = empty()
    a[0] = [nineToFive]
    b[1] = [nineToFive]
    expect(sameWeek(a, b)).toBe(false)
  })
})

describe('nextWindow', () => {
  it('suggests 9–17 on an empty day', () => {
    expect(nextWindow([])).toEqual(nineToFive)
  })

  it('suggests an hour right after the last window', () => {
    expect(nextWindow([morning])).toEqual({ startTime: '12:00', endTime: '13:00' })
  })

  it('stays within the day near midnight', () => {
    expect(nextWindow([{ startTime: '20:00', endTime: '23:30' }])).toEqual({
      startTime: '23:30',
      endTime: '24:00',
    })
    expect(nextWindow([{ startTime: '20:00', endTime: '24:00' }])).toEqual({
      startTime: '23:45',
      endTime: '24:00',
    })
  })
})

describe('copyMondayToWeekdays', () => {
  it('copies Monday to Tuesday–Friday and keeps the weekend', () => {
    const week: Week = [[morning, afternoon], [nineToFive], [], [], [], [morning], []]
    expect(copyMondayToWeekdays(week)).toEqual([
      [morning, afternoon],
      [morning, afternoon],
      [morning, afternoon],
      [morning, afternoon],
      [morning, afternoon],
      [morning],
      [],
    ])
  })
})
