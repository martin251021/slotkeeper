import { describe, expect, it } from 'vitest'
import {
  cancellationMailto,
  dayLabel,
  formatTimeRange,
  groupBookingsByDay,
  mailtoAddress,
  zonedDayKey,
} from './bookings'

// Central European Time, UTC+1 in December.
const ZONE = 'Europe/Bratislava'
const NOW = new Date('2026-12-08T10:00:00Z') // Tuesday, December 8

const booking = (startsAt: string, endsAt: string) => ({ startsAt, endsAt })

describe('zonedDayKey', () => {
  it('gives the date in the time zone, not in UTC', () => {
    expect(zonedDayKey('2026-12-08T23:30:00Z', 'UTC')).toBe('2026-12-08')
    expect(zonedDayKey('2026-12-08T23:30:00Z', ZONE)).toBe('2026-12-09')
    expect(zonedDayKey('2026-12-09T03:00:00Z', 'America/New_York')).toBe('2026-12-08')
  })

  it('accepts a Date', () => {
    expect(zonedDayKey(NOW, ZONE)).toBe('2026-12-08')
  })
})

describe('dayLabel', () => {
  it('names yesterday, today and tomorrow in the time zone', () => {
    expect(dayLabel('2026-12-07T12:00:00Z', ZONE, NOW)).toBe('Yesterday')
    expect(dayLabel('2026-12-08T15:00:00Z', ZONE, NOW)).toBe('Today')
    // Still 8 December in UTC, but already the 9th in Bratislava.
    expect(dayLabel('2026-12-08T23:30:00Z', ZONE, NOW)).toBe('Tomorrow')
  })

  it('shows weekday and date, with the year only when it is not this one', () => {
    expect(dayLabel('2026-12-15T10:00:00Z', ZONE, NOW)).toBe('Tuesday, December 15')
    expect(dayLabel('2027-01-04T10:00:00Z', ZONE, NOW)).toBe('Monday, January 4, 2027')
  })
})

describe('groupBookingsByDay', () => {
  it('groups consecutive bookings on the same day in the time zone', () => {
    const first = booking('2026-12-08T09:00:00Z', '2026-12-08T09:30:00Z')
    const second = booking('2026-12-08T13:00:00Z', '2026-12-08T13:30:00Z')
    const lateEvening = booking('2026-12-08T23:30:00Z', '2026-12-09T00:00:00Z')
    expect(groupBookingsByDay([first, second, lateEvening], ZONE, NOW)).toEqual([
      { key: '2026-12-08', label: 'Today', bookings: [first, second] },
      { key: '2026-12-09', label: 'Tomorrow', bookings: [lateEvening] },
    ])
  })

  it('keeps the order given and does not merge days that are not next to each other', () => {
    const today = booking('2026-12-08T09:00:00Z', '2026-12-08T09:30:00Z')
    const tomorrow = booking('2026-12-09T09:00:00Z', '2026-12-09T09:30:00Z')
    const todayAgain = booking('2026-12-08T13:00:00Z', '2026-12-08T13:30:00Z')
    expect(
      groupBookingsByDay([today, tomorrow, todayAgain], ZONE, NOW).map((day) => day.key),
    ).toEqual(['2026-12-08', '2026-12-09', '2026-12-08'])
  })

  it('returns no days for no bookings', () => {
    expect(groupBookingsByDay([], ZONE, NOW)).toEqual([])
  })
})

describe('formatTimeRange', () => {
  it('shows 24-hour times in the time zone', () => {
    expect(formatTimeRange(booking('2026-12-08T09:00:00Z', '2026-12-08T09:30:00Z'), ZONE)).toBe(
      '10:00–10:30',
    )
    expect(formatTimeRange(booking('2026-12-08T22:30:00Z', '2026-12-08T23:00:00Z'), ZONE)).toBe(
      '23:30–00:00',
    )
  })
})

describe('mailtoAddress', () => {
  it('leaves a plain address as it is', () => {
    expect(mailtoAddress('test.guest@example.com')).toBe('test.guest@example.com')
  })

  it('encodes characters that would end the address, but keeps the @', () => {
    expect(mailtoAddress('a+b?c&d%e#f@example.com')).toBe('a%2Bb%3Fc%26d%25e%23f@example.com')
  })
})

describe('cancellationMailto', () => {
  const link = cancellationMailto(
    {
      ...booking('2026-12-08T09:00:00Z', '2026-12-08T09:30:00Z'),
      guestName: 'Test Guest',
      guestEmail: 'test.guest@example.com',
    },
    {
      name: 'Demo Owner',
      timeZone: 'America/New_York',
      bookingPageUrl: 'https://example.com/u/demo',
    },
  )
  const [address, query] = link.split('?')
  const params = new URLSearchParams(query)

  it('addresses the guest', () => {
    expect(address).toBe('mailto:test.guest@example.com')
  })

  it('writes the subject and body in the owner’s time zone', () => {
    expect(params.get('subject')).toBe('Your booking on Tuesday, December 8 is cancelled')
    expect(params.get('body')).toBe(
      [
        'Hi Test Guest,',
        '',
        'I am sorry, but I had to cancel our booking on Tuesday, December 8, 04:00–04:30 (America/New York time).',
        'If you like, you can book another time here: https://example.com/u/demo',
        '',
        'Demo Owner',
      ].join('\n'),
    )
  })

  it('encodes spaces as %20, because mail apps do not read + as a space', () => {
    expect(query).not.toContain('+')
    expect(query).toContain('Hi%20Test%20Guest')
  })
})
