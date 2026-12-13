/** The owner's booking rules in the settings. Pure helpers, used by the form and its action. */
import type { components } from './api-schema'

export type BookingRules = components['schemas']['BookingRulesDto']
type Horizon = BookingRules['bookingHorizonDays']
type Notice = BookingRules['minNoticeMinutes']

/** The options the API accepts, with their labels, in ascending order (numeric keys). */
export const HORIZON_LABELS = {
  7: '1 week',
  14: '2 weeks',
  30: '30 days',
  60: '60 days',
  90: '90 days',
} satisfies Record<Horizon, string>

export const NOTICE_LABELS = {
  30: '30 minutes',
  60: '1 hour',
  120: '2 hours',
  240: '4 hours',
  720: '12 hours',
  1440: '1 day',
  2880: '2 days',
} satisfies Record<Notice, string>

/** The submitted form as the API's input; the API rejects anything that is not an option. */
export const bookingRulesFromForm = (formData: FormData): BookingRules => ({
  bookingHorizonDays: Number(formData.get('bookingHorizonDays')) as Horizon,
  minNoticeMinutes: Number(formData.get('minNoticeMinutes')) as Notice,
})
