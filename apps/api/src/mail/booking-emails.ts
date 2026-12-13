import { DateTime } from 'luxon'
import type { Booking } from '../bookings/booking.entity.js'
import type { User } from '../users/user.entity.js'
import { calendarInvite, type InviteMethod } from './calendar-invite.js'
import type { Attachment, Email } from './mailer.js'

export type BookingEmailContext = { booking: Booking; owner: User; webUrl: string }

export const bookingConfirmedEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `booking-confirmed/${booking.id}`,
    to: booking.guestEmail,
    replyTo: owner.email,
    subject: `Booked: ${owner.name}, ${formatShort(booking, guestZone(booking, owner))}`,
    paragraphs: [
      `Hi ${booking.guestName},`,
      `your booking with ${owner.name} is confirmed:`,
      { strong: formatSlot(booking, guestZone(booking, owner)) },
      ...where(owner, guestNoLink(owner)),
      'Need to cancel? Keep this email: the link below is the only way to do it.',
      { label: 'Manage your booking', href: `${webUrl}/bookings/${booking.cancelToken}` },
      `Reply to this email to reach ${owner.name}.`,
    ],
    attachments: [invitationAttachment('REQUEST', context, guestEvent(context))],
  })
}

export const newBookingEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `new-booking/${booking.id}`,
    to: owner.email,
    replyTo: booking.guestEmail,
    subject: `New booking: ${booking.guestName}, ${formatShort(booking, owner.timezone)}`,
    paragraphs: [
      `${booking.guestName} (${booking.guestEmail}) booked a time with you:`,
      { strong: formatSlot(booking, owner.timezone) },
      ...where(owner, ownerNoLink(booking)),
      { label: 'Your bookings', href: `${webUrl}/dashboard/bookings` },
      `Reply to this email to reach ${booking.guestName}.`,
    ],
    attachments: [invitationAttachment('REQUEST', context, ownerEvent(context))],
  })
}

export const cancelledByGuestEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `cancelled-by-guest/${booking.id}`,
    to: owner.email,
    replyTo: booking.guestEmail,
    subject: `Cancelled: ${booking.guestName}, ${formatShort(booking, owner.timezone)}`,
    paragraphs: [
      `${booking.guestName} (${booking.guestEmail}) cancelled their booking:`,
      { strong: formatSlot(booking, owner.timezone) },
      'The time is free again on your booking page.',
      { label: 'Your bookings', href: `${webUrl}/dashboard/bookings` },
    ],
    attachments: [invitationAttachment('CANCEL', context, ownerEvent(context))],
  })
}

export const cancelledByOwnerEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `cancelled-by-owner/${booking.id}`,
    to: booking.guestEmail,
    replyTo: owner.email,
    subject: `Cancelled: your booking with ${owner.name}`,
    paragraphs: [
      `Hi ${booking.guestName},`,
      `${owner.name} cancelled your booking:`,
      { strong: formatSlot(booking, guestZone(booking, owner)) },
      'You can book another time:',
      { label: `Book with ${owner.name}`, href: `${webUrl}/u/${owner.slug}` },
      `Reply to this email to reach ${owner.name}.`,
    ],
    attachments: [invitationAttachment('CANCEL', context, guestEvent(context))],
  })
}

/** To the guest who cancelled: the cancel update removes the event from their calendar. */
export const guestCancellationReceiptEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `guest-cancellation-receipt/${booking.id}`,
    to: booking.guestEmail,
    replyTo: owner.email,
    subject: `You cancelled: ${owner.name}, ${formatShort(booking, guestZone(booking, owner))}`,
    paragraphs: [
      `Hi ${booking.guestName},`,
      `you cancelled your booking with ${owner.name}:`,
      { strong: formatSlot(booking, guestZone(booking, owner)) },
      `We let ${owner.name} know.`,
      { label: `Book with ${owner.name}`, href: `${webUrl}/u/${owner.slug}` },
    ],
    attachments: [invitationAttachment('CANCEL', context, guestEvent(context))],
  })
}

/** To the owner who cancelled: the cancel update removes the event from their calendar. */
export const ownerCancellationReceiptEmail = (context: BookingEmailContext): Email => {
  const { booking, owner, webUrl } = context
  return render({
    id: `owner-cancellation-receipt/${booking.id}`,
    to: owner.email,
    replyTo: booking.guestEmail,
    subject: `You cancelled: ${booking.guestName}, ${formatShort(booking, owner.timezone)}`,
    paragraphs: [
      `You cancelled the booking with ${booking.guestName} (${booking.guestEmail}):`,
      { strong: formatSlot(booking, owner.timezone) },
      `We let ${booking.guestName} know.`,
      { label: 'Your bookings', href: `${webUrl}/dashboard/bookings` },
    ],
    attachments: [invitationAttachment('CANCEL', context, ownerEvent(context))],
  })
}

type CalendarEvent = { summary: string; description: string }

// The cancel link stays in the email: calendars are often shared, and the link cancels.
const guestEvent = ({ owner }: BookingEmailContext): CalendarEvent => ({
  summary: `Meeting with ${owner.name}`,
  description: [
    ...where(owner, guestNoLink(owner)).map(plain),
    'To cancel, use the link in your confirmation email.',
  ].join('\n'),
})

const ownerEvent = ({ booking, owner, webUrl }: BookingEmailContext): CalendarEvent => ({
  summary: `Meeting with ${booking.guestName}`,
  description: [
    `Guest: ${booking.guestName} (${booking.guestEmail})`,
    ...where(owner, ownerNoLink(booking)).map(plain),
    `Your bookings: ${webUrl}/dashboard/bookings`,
  ].join('\n'),
})

const invitationAttachment = (
  method: InviteMethod,
  { booking, owner, webUrl }: BookingEmailContext,
  event: CalendarEvent,
): Attachment => ({
  filename: 'invite.ics',
  content: calendarInvite({ method, booking, owner, webUrl, ...event }),
  contentType: `text/calendar; charset=utf-8; method=${method}`,
})

const guestNoLink = (owner: User): string => `${owner.name} will send you the video call link.`
const ownerNoLink = (booking: Booking): string => `Video call: send ${booking.guestName} the link.`

/**
 * Where the meeting takes place, when the owner has set it: the call link or the address.
 * `noLink` is said for a video call without a link, which the owner sends to the guest.
 */
const where = ({ locationKind, locationDetails }: User, noLink: string): Paragraph[] => {
  if (locationKind === 'in_person' && locationDetails) return [`Where: ${locationDetails}`]
  if (locationKind !== 'video') return []
  return [locationDetails ? { label: 'Join the video call', href: locationDetails } : noLink]
}

const guestZone = (booking: Booking, owner: User): string => booking.guestTimezone ?? owner.timezone

export const formatSlot = (booking: Booking, zone: string): string => {
  const start = DateTime.fromJSDate(booking.startsAt, { zone }).setLocale('en-GB')
  const end = DateTime.fromJSDate(booking.endsAt, { zone })
  return `${start.toFormat('cccc d LLLL yyyy, HH:mm')}–${end.toFormat('HH:mm')} (${zone})`
}

const formatShort = (booking: Booking, zone: string): string =>
  DateTime.fromJSDate(booking.startsAt, { zone }).setLocale('en-GB').toFormat('ccc d LLL, HH:mm')

type Paragraph = string | { strong: string } | { label: string; href: string }

const plain = (p: Paragraph): string =>
  typeof p === 'string' ? p : 'strong' in p ? p.strong : `${p.label}: ${p.href}`

const render = ({
  paragraphs,
  ...email
}: Omit<Email, 'text' | 'html'> & { paragraphs: Paragraph[] }): Email => {
  const text = paragraphs.map(plain).join('\n\n')

  const html = paragraphs
    .map((p) => {
      if (typeof p === 'string') return `<p>${escapeHtml(p)}</p>`
      if ('strong' in p) return `<p><strong>${escapeHtml(p.strong)}</strong></p>`
      return `<p><a href="${escapeHtml(p.href)}">${escapeHtml(p.label)}</a></p>`
    })
    .join('\n')

  return {
    ...email,
    text: `${text}\n\n-- \nSlotkeeper\n`,
    html: `<div style="font-family: system-ui, sans-serif; font-size: 15px; line-height: 1.5">\n${html}\n</div>`,
  }
}

const escapeHtml = (value: string): string =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
