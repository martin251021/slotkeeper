'use client'

import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { useScrollEdges } from '@/hooks/use-scroll-edges'
import type { Slot } from '@/lib/api/types'
import { dayKey, formatDay, formatMonth, formatTime, monthKey } from '@/lib/time/local'
import { cn } from '@/lib/utils'

/**
 * Beside the calendar, as tall as its month caption (32px, `--caption-size` in Calendar) and
 * centred in it, so the day and the month read on one line.
 */
const DAY_HEADING = 'font-medium md:flex md:h-8 md:shrink-0 md:items-center'

/** A grid of times on small screens, one column next to the calendar from `md` up. */
const TIMES_LIST = 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:flex md:flex-col'

type DayTimesProps = { day: string; slots: Slot[]; onPick: (startsAt: string) => void }

/** A fade over the top or bottom of the scrolled times, clear of the scrollbar (`pr-6`). */
const EDGE_FADE = cn(
  'pointer-events-none absolute left-0 right-6 h-8',
  'from-card to-transparent',
  'transition-opacity',
)

type NoFreeTimesProps = {
  month: string
  /** The first free time after the month, if there is one within the horizon. */
  next: Slot | null
  /** Whether the guest is looking at the current month (so nothing is free at all). */
  isFirstMonth: boolean
  onShowMonth: (month: string) => void
}

/**
 * The free times of one day, as buttons that open the booking form. Next to the calendar it
 * fills the column without growing it (absolute), and the list scrolls within the calendar's
 * height; the parent must be `relative` there. Its edges fade where more times are hidden.
 */
export function DayTimes({ day, slots, onPick }: DayTimesProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const { canScrollUp, canScrollDown } = useScrollEdges(listRef)

  return (
    <div className="flex flex-col gap-4 md:absolute md:inset-0 md:gap-6">
      <h2 className={DAY_HEADING}>{formatDay(day)}</h2>
      <div className="relative md:flex md:min-h-0 md:flex-1 md:flex-col">
        <div
          ref={listRef}
          className={cn(TIMES_LIST, 'md:min-h-0 md:flex-1 md:overflow-y-auto md:pr-6')}
        >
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
        <div
          aria-hidden="true"
          className={cn(EDGE_FADE, 'top-0 bg-linear-to-b', !canScrollUp && 'opacity-0')}
        />
        <div
          aria-hidden="true"
          className={cn(EDGE_FADE, 'bottom-0 bg-linear-to-t', !canScrollDown && 'opacity-0')}
        />
      </div>
    </div>
  )
}

export function DayTimesSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4 md:gap-6" aria-hidden="true">
      <div className={DAY_HEADING}>
        <div className="h-5 w-40 rounded bg-muted" />
      </div>
      <div className={TIMES_LIST}>
        {Array.from({ length: 6 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: placeholders without identity
          <div key={i} className="h-9 rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  )
}

/** Shown instead of the times when the month has no free day, with a way to the next one. */
export function NoFreeTimes({ month, next, isFirstMonth, onShowMonth }: NoFreeTimesProps) {
  return (
    <div className="flex flex-col items-start gap-3 text-sm">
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
