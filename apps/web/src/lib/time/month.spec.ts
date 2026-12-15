import { describe, expect, it } from 'vitest'
import { paddedMonthRange, parseMonth, pickMonth, utcMonthOf } from './month'

describe('parseMonth', () => {
  it('accepts a YYYY-MM month', () => {
    expect(parseMonth('2027-01')).toBe('2027-01')
    expect(parseMonth('2026-12')).toBe('2026-12')
  })

  it('rejects anything else', () => {
    for (const value of [undefined, '', '2027-13', '2027-00', '2027-1', '2027-01-05', 'x']) {
      expect(parseMonth(value)).toBeNull()
    }
    expect(parseMonth(['2027-01', '2027-02'])).toBeNull()
  })
})

describe('paddedMonthRange', () => {
  it('spans the month and a day on each side, in UTC', () => {
    const { start, end } = paddedMonthRange('2026-12')
    expect(new Date(start).toISOString()).toBe('2026-11-30T00:00:00.000Z')
    expect(new Date(end).toISOString()).toBe('2027-01-02T00:00:00.000Z')
  })

  it('stays within the 42 days one slots request allows', () => {
    const { start, end } = paddedMonthRange('2027-01')
    expect((end - start) / 86_400_000).toBe(33)
  })
})

it('gives the UTC month of an instant', () => {
  expect(utcMonthOf(Date.parse('2026-12-31T23:30:00.000Z'))).toBe('2026-12')
})

describe('pickMonth', () => {
  const at = (iso: string) => Date.parse(iso)

  it('takes the current UTC month by default', () => {
    expect(pickMonth(null, at('2026-12-13T10:00:00Z'), 60)).toBe('2026-12')
  })

  it('takes a requested month within the horizon', () => {
    expect(pickMonth('2027-01', at('2026-12-13T10:00:00Z'), 60)).toBe('2027-01')
  })

  it('keeps the previous month while a guest behind UTC can still be in it', () => {
    // 20:00 on 31 December in New York.
    expect(pickMonth('2026-12', at('2027-01-01T01:00:00Z'), 60)).toBe('2026-12')
  })

  it('replaces a past month with the current one', () => {
    expect(pickMonth('2026-11', at('2026-12-13T10:00:00Z'), 60)).toBe('2026-12')
    expect(pickMonth('2026-12', at('2027-01-01T13:00:00Z'), 60)).toBe('2027-01')
  })

  it('stops at the month the booking horizon ends in', () => {
    expect(pickMonth('2030-05', at('2026-12-13T10:00:00Z'), 60)).toBe('2027-02')
    expect(pickMonth('2027-01', at('2026-12-13T10:00:00Z'), 7)).toBe('2026-12')
  })
})
