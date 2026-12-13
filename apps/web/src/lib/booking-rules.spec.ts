import { describe, expect, it } from 'vitest'
import { bookingRulesFromForm, HORIZON_LABELS, NOTICE_LABELS } from './booking-rules'

describe('bookingRulesFromForm', () => {
  it('reads both selects as numbers', () => {
    const formData = new FormData()
    formData.set('bookingHorizonDays', '30')
    formData.set('minNoticeMinutes', '1440')
    expect(bookingRulesFromForm(formData)).toEqual({
      bookingHorizonDays: 30,
      minNoticeMinutes: 1440,
    })
  })
})

describe('labels', () => {
  it('list the options from the shortest', () => {
    expect(Object.keys(HORIZON_LABELS)).toEqual(['7', '14', '30', '60', '90'])
    expect(Object.values(NOTICE_LABELS).at(0)).toBe('30 minutes')
  })
})
