/**
 * The one way we write a date: "Monday, December 14", or "Monday, December 14, 2027" with the
 * year. In `timeZone` when given (the owner's, on the server), else in the runtime's own zone
 * (the guest's, in the browser).
 */
export const formatDate = (
  instant: string | Date,
  { timeZone, withYear = false }: { timeZone?: string; withYear?: boolean } = {},
): string => {
  return new Date(instant).toLocaleDateString('en-US', {
    timeZone,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: withYear ? 'numeric' : undefined,
  })
}
