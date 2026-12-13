import type { Booking } from '../bookings/booking.entity.js'
import type { User } from '../users/user.entity.js'

/** REQUEST adds or updates the event in the recipient's calendar, CANCEL removes it. */
export type InviteMethod = 'REQUEST' | 'CANCEL'

export type CalendarInviteInput = {
  method: InviteMethod
  booking: Booking
  owner: User
  webUrl: string
  /** Differs per recipient: the guest meets the owner, the owner meets the guest. */
  summary: string
  description: string
}

/**
 * An iCalendar (RFC 5545) invite for one booking. The UID stays the same for the life of the
 * booking, so a cancel (and later a reschedule) replaces the event the invite created.
 */
export const calendarInvite = ({
  method,
  booking,
  owner,
  webUrl,
  summary,
  description,
}: CalendarInviteInput): string => {
  const cancel = method === 'CANCEL'
  const stamp = cancel ? (booking.cancelledAt ?? new Date()) : (booking.createdAt ?? new Date())
  const location = meetingLocation(owner)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Slotkeeper//Bookings//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${inviteUid(booking, webUrl)}`,
    `DTSTAMP:${utc(stamp)}`,
    `DTSTART:${utc(booking.startsAt)}`,
    `DTEND:${utc(booking.endsAt)}`,
    `SEQUENCE:${cancel ? 1 : 0}`,
    `STATUS:${cancel ? 'CANCELLED' : 'CONFIRMED'}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    ...(location ? [`LOCATION:${escapeText(location)}`] : []),
    `ORGANIZER;CN=${param(owner.name)}:mailto:${owner.email}`,
    `ATTENDEE;CN=${param(booking.guestName)};ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;RSVP=FALSE:mailto:${booking.guestEmail}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `${lines.map(fold).join('\r\n')}\r\n`
}

/** Unique across apps thanks to the domain; `WEB_URL` may be unset locally. */
export const inviteUid = (booking: Booking, webUrl: string): string =>
  `${booking.id}@${URL.parse(webUrl)?.hostname || 'slotkeeper.local'}`

/** What a calendar shows as the place: the address, the call link, or just "Video call". */
export const meetingLocation = ({ locationKind, locationDetails }: User): string | null => {
  if (locationKind === 'video') return locationDetails ?? 'Video call'
  return locationKind === 'in_person' ? locationDetails : null
}

/** 20270112T090000Z */
export const utc = (date: Date): string =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '')

/** Any line break becomes `\\n`; other control characters are dropped, so no value starts a line. */
const escapeText = (value: string): string =>
  value
    .replace(/[\\;,]/g, (char) => `\\${char}`)
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(CONTROL, '')

/** A parameter value such as CN: quoted, as it may hold ":" or ";"; quotes are not allowed in it. */
const param = (value: string): string => `"${value.replace(CONTROL, '').replace(/"/g, '')}"`

// biome-ignore lint/suspicious/noControlCharactersInRegex: matching them is the point
const CONTROL = /[\x00-\x1f\x7f]/g

/** Lines longer than 75 bytes continue on the next line after a space, never inside a character. */
const fold = (line: string): string => {
  const parts: string[] = []
  let part = ''
  let bytes = 0
  for (const char of line) {
    const size = Buffer.byteLength(char)
    // The space that starts a continuation line counts towards its 75 bytes.
    if (bytes + size > (parts.length ? 74 : 75)) {
      parts.push(part)
      part = ''
      bytes = 0
    }
    part += char
    bytes += size
  }
  parts.push(part)
  return parts.join('\r\n ')
}
