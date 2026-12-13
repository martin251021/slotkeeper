import type { Booking } from '../bookings/booking.entity.js'
import type { User } from '../users/user.entity.js'
import {
  bookingConfirmedEmail,
  cancelledByGuestEmail,
  cancelledByOwnerEmail,
  formatSlot,
  guestCancellationReceiptEmail,
  newBookingEmail,
  ownerCancellationReceiptEmail,
} from './booking-emails.js'

const owner = {
  name: 'Owner <Ltd>',
  email: 'owner@example.com',
  slug: 'owner',
  timezone: 'Europe/Bratislava',
} as User

const booking = (fields: Partial<Booking> = {}) =>
  ({
    id: 'b1',
    guestName: 'Jana',
    guestEmail: 'jana@example.com',
    guestTimezone: null,
    // 09:00 UTC = 10:00 in Bratislava (winter).
    startsAt: new Date('2027-01-12T09:00:00Z'),
    endsAt: new Date('2027-01-12T09:30:00Z'),
    cancelToken: 'token-1',
    ...fields,
  }) as Booking

const webUrl = 'https://slotkeeper.dev'

describe('formatSlot', () => {
  it('shows the day, the time range and the zone', () => {
    expect(formatSlot(booking(), 'Europe/Bratislava')).toBe(
      'Tuesday 12 January 2027, 10:00–10:30 (Europe/Bratislava)',
    )
  })

  it('moves to the previous day where the zone is behind', () => {
    const late = booking({
      startsAt: new Date('2027-01-12T01:00:00Z'),
      endsAt: new Date('2027-01-12T01:30:00Z'),
    })
    expect(formatSlot(late, 'America/New_York')).toBe(
      'Monday 11 January 2027, 20:00–20:30 (America/New_York)',
    )
  })
})

describe('booking emails', () => {
  it("confirms to the guest in the guest's zone, with the cancel link", () => {
    const email = bookingConfirmedEmail({
      booking: booking({ guestTimezone: 'Asia/Tokyo' }),
      owner,
      webUrl,
    })
    expect(email).toMatchObject({
      id: 'booking-confirmed/b1',
      to: 'jana@example.com',
      replyTo: 'owner@example.com',
      subject: 'Booked: Owner <Ltd>, Tue 12 Jan, 18:00',
    })
    expect(email.text).toContain('Tuesday 12 January 2027, 18:00–18:30 (Asia/Tokyo)')
    expect(email.text).toContain('Manage your booking: https://slotkeeper.dev/bookings/token-1')
    expect(email.html).toContain('<a href="https://slotkeeper.dev/bookings/token-1">')
  })

  it("falls back to the owner's zone for the guest", () => {
    const email = bookingConfirmedEmail({ booking: booking(), owner, webUrl })
    expect(email.text).toContain('10:00–10:30 (Europe/Bratislava)')
  })

  it("writes to the owner in the owner's zone, whatever the guest's", () => {
    const context = { booking: booking({ guestTimezone: 'Asia/Tokyo' }), owner, webUrl }
    for (const email of [newBookingEmail(context), cancelledByGuestEmail(context)]) {
      expect(email).toMatchObject({ to: 'owner@example.com', replyTo: 'jana@example.com' })
      expect(email.text).toContain('10:00–10:30 (Europe/Bratislava)')
    }
  })

  it('links the guest to the booking page after the owner cancels', () => {
    const email = cancelledByOwnerEmail({ booking: booking(), owner, webUrl })
    expect(email).toMatchObject({ id: 'cancelled-by-owner/b1', to: 'jana@example.com' })
    expect(email.text).toContain('https://slotkeeper.dev/u/owner')
  })

  it('tells both sides where to meet: the call link or the address', () => {
    const video = { ...owner, locationKind: 'video', locationDetails: 'https://meet.example.com/x' }
    const inPerson = {
      ...owner,
      locationKind: 'in_person',
      locationDetails: 'Main St 1, Bratislava',
    }
    for (const build of [bookingConfirmedEmail, newBookingEmail]) {
      const call = build({ booking: booking(), owner: video as User, webUrl })
      expect(call.text).toContain('Join the video call: https://meet.example.com/x')
      expect(call.html).toContain('<a href="https://meet.example.com/x">Join the video call</a>')

      const office = build({ booking: booking(), owner: inPerson as User, webUrl })
      expect(office.text).toContain('Where: Main St 1, Bratislava')
    }
  })

  it('says who sends the link of a video call without one', () => {
    const video = { ...owner, locationKind: 'video', locationDetails: null } as User
    const context = { booking: booking(), owner: video, webUrl }
    expect(bookingConfirmedEmail(context).text).toContain(
      'Owner <Ltd> will send you the video call link.',
    )
    expect(newBookingEmail(context).text).toContain('Video call: send Jana the link.')
  })

  it('says nothing about the place when the owner has not set it', () => {
    const email = bookingConfirmedEmail({ booking: booking(), owner, webUrl })
    expect(email.text).not.toMatch(/Where:|video call/)
  })

  it('escapes names in the HTML, not in the text', () => {
    const email = newBookingEmail({
      booking: booking({ guestName: '<script>x</script>' }),
      owner,
      webUrl,
    })
    expect(email.html).not.toContain('<script>')
    expect(email.html).toContain('&#60;script&#62;')
    expect(email.text).toContain('<script>x</script> (jana@example.com) booked')
  })

  it('attaches a calendar invite to both confirmations, titled for each side', () => {
    const context = { booking: booking(), owner, webUrl }
    const toGuest = bookingConfirmedEmail(context).attachments?.[0]
    const toOwner = newBookingEmail(context).attachments?.[0]
    expect(toGuest).toMatchObject({
      filename: 'invite.ics',
      contentType: 'text/calendar; charset=utf-8; method=REQUEST',
    })
    expect(toGuest?.content).toContain('SUMMARY:Meeting with Owner <Ltd>')
    expect(toGuest?.content).toContain('To cancel\\, use the link in your confirmation email.')
    expect(toGuest?.content).not.toContain('token-1')
    expect(toOwner?.content).toContain('SUMMARY:Meeting with Jana')
    expect(toOwner?.content).toContain('Guest: Jana (jana@example.com)')
  })

  it('attaches a calendar cancel to every cancellation email, to both sides', () => {
    const context = { booking: booking(), owner, webUrl }
    const emails = [
      cancelledByGuestEmail(context),
      guestCancellationReceiptEmail(context),
      cancelledByOwnerEmail(context),
      ownerCancellationReceiptEmail(context),
    ]
    for (const email of emails) {
      expect(email.attachments?.[0]?.contentType).toBe(
        'text/calendar; charset=utf-8; method=CANCEL',
      )
      expect(email.attachments?.[0]?.content).toContain('UID:b1@slotkeeper.dev')
    }
  })

  it('sends the side that cancelled a receipt', () => {
    const context = { booking: booking(), owner, webUrl }
    expect(guestCancellationReceiptEmail(context)).toMatchObject({
      id: 'guest-cancellation-receipt/b1',
      to: 'jana@example.com',
      replyTo: 'owner@example.com',
      subject: 'You cancelled: Owner <Ltd>, Tue 12 Jan, 10:00',
    })
    expect(ownerCancellationReceiptEmail(context)).toMatchObject({
      id: 'owner-cancellation-receipt/b1',
      to: 'owner@example.com',
      replyTo: 'jana@example.com',
      subject: 'You cancelled: Jana, Tue 12 Jan, 10:00',
    })
  })
})
