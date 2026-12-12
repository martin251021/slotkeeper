import { DateTime } from 'luxon'
import type { Booking } from '../bookings/booking.entity.js'
import type { User } from '../users/user.entity.js'
import type { Email } from './mailer.js'

export type BookingEmailContext = { booking: Booking; owner: User; webUrl: string }

export const bookingConfirmedEmail = ({ booking, owner, webUrl }: BookingEmailContext): Email =>
  render({
    id: `booking-confirmed/${booking.id}`,
    to: booking.guestEmail,
    replyTo: owner.email,
    subject: `Booked: ${owner.name}, ${formatShort(booking, guestZone(booking, owner))}`,
    paragraphs: [
      `Hi ${booking.guestName},`,
      `your booking with ${owner.name} is confirmed:`,
      { strong: formatSlot(booking, guestZone(booking, owner)) },
      ...where(owner, `${owner.name} will send you the video call link.`),
      'Need to cancel? Keep this email: the link below is the only way to do it.',
      { label: 'Manage your booking', href: `${webUrl}/bookings/${booking.cancelToken}` },
      `Reply to this email to reach ${owner.name}.`,
    ],
  })

export const newBookingEmail = ({ booking, owner, webUrl }: BookingEmailContext): Email =>
  render({
    id: `new-booking/${booking.id}`,
    to: owner.email,
    replyTo: booking.guestEmail,
    subject: `New booking: ${booking.guestName}, ${formatShort(booking, owner.timezone)}`,
    paragraphs: [
      `${booking.guestName} (${booking.guestEmail}) booked a time with you:`,
      { strong: formatSlot(booking, owner.timezone) },
      ...where(owner, `Video call: send ${booking.guestName} the link.`),
      { label: 'Your bookings', href: `${webUrl}/dashboard/bookings` },
      `Reply to this email to reach ${booking.guestName}.`,
    ],
  })

export const cancelledByGuestEmail = ({ booking, owner, webUrl }: BookingEmailContext): Email =>
  render({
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
  })

export const cancelledByOwnerEmail = ({ booking, owner, webUrl }: BookingEmailContext): Email =>
  render({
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
  })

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

const render = ({
  paragraphs,
  ...email
}: Omit<Email, 'text' | 'html'> & { paragraphs: Paragraph[] }): Email => {
  const text = paragraphs
    .map((p) => (typeof p === 'string' ? p : 'strong' in p ? p.strong : `${p.label}: ${p.href}`))
    .join('\n\n')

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
