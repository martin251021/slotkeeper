import type { Booking } from '../../bookings/booking.entity.js'
import { DemoBookingDto } from './demo-bookings.dto.js'

/** The anonymization itself; the endpoint is covered in test/demo.e2e-spec.ts. */
describe('DemoBookingDto.from', () => {
  const booking = (isSample: boolean) =>
    ({
      id: '00000000-0000-4000-8000-000000000001',
      guestName: 'Real Visitor',
      guestEmail: 'real.visitor@example.com',
      startsAt: new Date('2026-01-05T08:00:00Z'),
      endsAt: new Date('2026-01-05T08:30:00Z'),
      status: 'cancelled',
      cancelledBy: 'guest',
      isSample,
    }) as Booking

  it('keeps a sample booking in full', () => {
    expect(DemoBookingDto.from(booking(true))).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      guestName: 'Real Visitor',
      guestEmail: 'real.visitor@example.com',
      startsAt: '2026-01-05T08:00:00.000Z',
      endsAt: '2026-01-05T08:30:00.000Z',
      status: 'cancelled',
      cancelledBy: 'guest',
    })
  })

  it("hides the guest's name and email of a visitor's booking, keeping time and status", () => {
    const dto = DemoBookingDto.from(booking(false))
    expect(dto).toEqual({
      id: '00000000-0000-4000-8000-000000000001',
      guestName: null,
      guestEmail: null,
      startsAt: '2026-01-05T08:00:00.000Z',
      endsAt: '2026-01-05T08:30:00.000Z',
      status: 'cancelled',
      cancelledBy: 'guest',
    })
    expect(JSON.stringify(dto)).not.toMatch(/Real Visitor|real\.visitor/)
  })
})
