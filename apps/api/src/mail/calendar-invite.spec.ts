import type { Booking } from '../bookings/booking.entity.js'
import type { User } from '../users/user.entity.js'
import { calendarInvite, inviteUid, meetingLocation } from './calendar-invite.js'

const owner = {
  name: 'Owner; "Ltd"',
  email: 'owner@example.com',
  locationKind: 'in_person',
  locationDetails: 'Main Street 1, Prague',
} as User

const booking = {
  id: 'b1',
  guestName: 'Jana',
  guestEmail: 'jana@example.com',
  startsAt: new Date('2027-01-12T09:00:00Z'),
  endsAt: new Date('2027-01-12T09:30:00Z'),
  createdAt: new Date('2027-01-05T08:15:30.123Z'),
  cancelledAt: new Date('2027-01-06T10:00:00Z'),
} as Booking

const invite = (
  method: 'REQUEST' | 'CANCEL',
  fields: Partial<Parameters<typeof calendarInvite>[0]> = {},
) =>
  calendarInvite({
    method,
    booking,
    owner,
    webUrl: 'https://slotkeeper.dev',
    summary: 'Meeting with Jana',
    description: 'Line one\nLine two',
    ...fields,
  })

/** The content lines, unfolded. */
const unfold = (ics: string): string[] => ics.replace(/\r\n /g, '').split('\r\n')

describe('calendarInvite', () => {
  it('describes the booking as an event in UTC', () => {
    const lines = unfold(invite('REQUEST'))
    expect(lines).toEqual(
      expect.arrayContaining([
        'METHOD:REQUEST',
        'UID:b1@slotkeeper.dev',
        'DTSTAMP:20270105T081530Z',
        'DTSTART:20270112T090000Z',
        'DTEND:20270112T093000Z',
        'SEQUENCE:0',
        'STATUS:CONFIRMED',
        'SUMMARY:Meeting with Jana',
        'LOCATION:Main Street 1\\, Prague',
        'ORGANIZER;CN="Owner; Ltd":mailto:owner@example.com',
      ]),
    )
    expect(lines.at(-1)).toBe('')
    expect(lines[0]).toBe('BEGIN:VCALENDAR')
  })

  it('cancels the same event with a higher sequence', () => {
    const lines = unfold(invite('CANCEL'))
    expect(lines).toEqual(
      expect.arrayContaining([
        'METHOD:CANCEL',
        'UID:b1@slotkeeper.dev',
        'DTSTAMP:20270106T100000Z',
        'SEQUENCE:1',
        'STATUS:CANCELLED',
      ]),
    )
  })

  it('escapes text values', () => {
    const lines = unfold(invite('REQUEST', { summary: 'a, b; c\\d' }))
    expect(lines).toContain('SUMMARY:a\\, b\\; c\\\\d')
    expect(lines).toContain('DESCRIPTION:Line one\\nLine two')
  })

  it('lets no name start a line of its own', () => {
    const name = 'Jana\rURL:https://evil.example\u0000"'
    const ics = invite('REQUEST', {
      summary: `Meeting with ${name}`,
      booking: { ...booking, guestName: name },
    })
    const lines = unfold(ics)
    expect(lines).toContain('SUMMARY:Meeting with Jana\\nURL:https://evil.example"')
    expect(lines.find((line) => line.startsWith('ATTENDEE'))).toMatch(
      /^ATTENDEE;CN="JanaURL:https:\/\/evil.example";/,
    )
    expect(lines.some((line) => line.startsWith('URL'))).toBe(false)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n\0]/)
  })

  it('ends lines with CRLF and folds them at 75 bytes, never inside a character', () => {
    const ics = invite('REQUEST', { description: 'Žltý kôň úpel ďábelské ódy. '.repeat(10) })
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    for (const line of ics.split('\r\n')) {
      expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75)
      expect(line).not.toContain('�')
    }
    expect(unfold(ics)).toContain(`DESCRIPTION:${'Žltý kôň úpel ďábelské ódy. '.repeat(10)}`)
  })
})

describe('inviteUid', () => {
  it('falls back to a fixed domain without WEB_URL', () => {
    expect(inviteUid(booking, '')).toBe('b1@slotkeeper.local')
  })
})

describe('meetingLocation', () => {
  it('is the link or the address, "Video call" without a link, and nothing when not set', () => {
    const at = (locationKind: User['locationKind'], locationDetails: string | null) =>
      meetingLocation({ locationKind, locationDetails } as User)
    expect(at('video', 'https://meet.example.com/x')).toBe('https://meet.example.com/x')
    expect(at('video', null)).toBe('Video call')
    expect(at('in_person', 'Main Street 1')).toBe('Main Street 1')
    expect(at(null, null)).toBeNull()
  })
})
