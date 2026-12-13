import { Button } from '@/components/ui/button'
import type { Slot } from '@/lib/api'
import { dayKey, formatDay, formatMonth, formatTime, monthKey } from '@/lib/local-time'
import { cn } from '@/lib/utils'

/** A grid of times on small screens, one column next to the calendar from `md` up. */
const TIMES_LIST = 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:flex md:flex-col'

type DayTimesProps = { day: string; slots: Slot[]; onPick: (startsAt: string) => void }

/**
 * The free times of one day, as buttons that open the booking form. Next to the calendar it
 * fills the column without growing it (absolute), and the list scrolls within the calendar's
 * height; the parent must be `relative` there.
 */
export function DayTimes({ day, slots, onPick }: DayTimesProps) {
  return (
    <div className="flex flex-col gap-4 md:absolute md:inset-0">
      <h2 className="font-medium">{formatDay(day)}</h2>
      <div className={cn(TIMES_LIST, 'md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-1')}>
        {slots.map((slot) => (
          <Button
            key={slot.startsAt}
            variant="outline"
            size="lg"
            onClick={() => onPick(slot.startsAt)}
          >
            {formatTime(slot.startsAt)}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function DayTimesSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4" aria-hidden="true">
      <div className="h-5 w-40 rounded bg-muted" />
      <div className={TIMES_LIST}>
        {Array.from({ length: 6 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
          <div key={i} className="h-9 rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  )
}

type NoFreeTimesProps = {
  month: string
  /** The first free time after the month, if there is one within the horizon. */
  next: Slot | null
  /** Whether the guest is looking at the current month (so nothing is free at all). */
  isFirstMonth: boolean
  onShowMonth: (month: string) => void
}

/** Shown instead of the times when the month has no free day, with a way to the next one. */
export function NoFreeTimes({ month, next, isFirstMonth, onShowMonth }: NoFreeTimesProps) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border p-4 text-sm">
      <p className="text-muted-foreground">
        {next || !isFirstMonth
          ? `No free times in ${formatMonth(month)}.`
          : 'There are no free times to book right now.'}
      </p>
      {next && (
        <Button variant="outline" onClick={() => onShowMonth(monthKey(next.startsAt))}>
          Next available: {formatDay(dayKey(next.startsAt))}
        </Button>
      )}
    </div>
  )
}
