'use client'

import { usePathname, useRouter } from 'next/navigation'
import {
  useEffect,
  useEffectEvent,
  useOptimistic,
  useState,
  useSyncExternalStore,
  useTransition,
} from 'react'
import { Calendar } from '@/components/ui/calendar'
import type { Slot } from '@/lib/api/types'
import {
  dayKey,
  dayKeyToDate,
  groupSlotsByDay,
  monthInDays,
  monthKey,
  monthKeyToDate,
} from '@/lib/time/local'
import { cn } from '@/lib/utils'
import { BookingCardSection } from './booking-card'
import { BookingForm } from './booking-form'
import { DayTimes, DayTimesSkeleton, NoFreeTimes } from './day-times'

type Props = {
  slug: string
  /** The month fetched, YYYY-MM. */
  month: string
  /** Its free slots, padded by a day on each side for the guest's time zone. */
  slots: Slot[]
  /** The first free slot after the month, when the server looked for one. */
  nextSlot: Slot | null
  durationMinutes: number
  horizonDays: number
}

/**
 * A month calendar of the days with free times, and the times of the chosen day, in the guest's
 * own time zone. The server does not know that zone, so this renders on the client only (a
 * skeleton before that). Changing the month loads it through the `?month=` search param.
 */
export function SlotPicker(props: Props) {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  if (!isClient) return <SlotPickerSkeleton />
  return <MonthPicker {...props} />
}

function MonthPicker({ slug, month, slots, nextSlot, durationMinutes, horizonDays }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const [pending, startTransition] = useTransition()
  // Shows the new month at once while its slots load.
  const [shownMonth, setShownMonth] = useOptimistic(month)
  const [day, setDay] = useState<string | null>(null)
  const [startsAt, setStartsAt] = useState<string | null>(null)

  const firstMonth = monthKey(new Date())
  const lastMonth = monthInDays(horizonDays)

  const showMonth = (target: string, replace = false) => {
    startTransition(() => {
      setShownMonth(target)
      const href = `${pathname}?month=${target}`
      if (replace) router.replace(href, { scroll: false })
      else router.push(href, { scroll: false })
    })
  }

  // The server picks the month in UTC. A guest ahead of UTC can already be in the next month,
  // which the calendar cannot go back from; load that one instead.
  const behind = month < firstMonth
  const catchUp = useEffectEvent(() => showMonth(firstMonth, true))
  useEffect(() => {
    if (behind) catchUp()
  }, [behind])

  // Checked first: after a booking the slot leaves the list, but its confirmation must stay.
  if (startsAt) {
    const slot = slots.find((s) => s.startsAt === startsAt) ?? {
      startsAt,
      endsAt: new Date(Date.parse(startsAt) + durationMinutes * 60_000).toISOString(),
    }
    return <BookingForm slug={slug} slot={slot} onBack={() => setStartsAt(null)} />
  }

  const loading = pending || behind || shownMonth !== month
  const byDay = loading ? new Map<string, Slot[]>() : groupSlotsByDay(slots, month)
  const selectedDay = day && byDay.has(day) ? day : byDay.keys().next().value
  // The first free time after the month: in the padding past its end, or found by the server.
  const next = slots.find((slot) => monthKey(slot.startsAt) > month) ?? nextSlot
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone

  return (
    <>
      <section aria-label="Choose a time" aria-busy={loading} className={PICKER_GRID}>
        <div className={CALENDAR_CELL}>
          <Calendar
            mode="single"
            required
            weekStartsOn={1}
            showOutsideDays={false}
            // Six rows in every month, the extra ones empty, so the card keeps its height.
            fixedWeeks
            month={monthKeyToDate(shownMonth)}
            onMonthChange={(date) => showMonth(monthKey(date))}
            startMonth={monthKeyToDate(firstMonth)}
            endMonth={monthKeyToDate(lastMonth)}
            selected={selectedDay ? dayKeyToDate(selectedDay) : undefined}
            onSelect={(date) => setDay(dayKey(date))}
            disabled={(date) => !byDay.has(dayKey(date))}
            modifiers={{ bookable: (date) => byDay.has(dayKey(date)) }}
            modifiersClassNames={{ bookable: BOOKABLE_DAY }}
            className={cn('bg-transparent p-3', CELL_SIZE, loading && 'animate-pulse')}
          />
        </div>

        <BookingCardSection className={TIMES_CELL}>
          <div className="relative flex min-w-0 flex-1 flex-col">
            {loading ? (
              <DayTimesSkeleton />
            ) : selectedDay ? (
              <DayTimes
                // Remounted per day, so a new day's times start scrolled to the top.
                key={selectedDay}
                day={selectedDay}
                slots={byDay.get(selectedDay) ?? []}
                onPick={setStartsAt}
              />
            ) : (
              <NoFreeTimes
                month={month}
                next={next}
                isFirstMonth={month === firstMonth}
                onShowMonth={showMonth}
              />
            )}
          </div>
        </BookingCardSection>
      </section>
      {/* Lower than a section, but its text in line with theirs. */}
      <p className="border-t px-4 py-3 text-xs text-muted-foreground sm:px-6">
        {durationMinutes}-minute slots · times shown in {timeZone}
      </p>
    </>
  )
}

/**
 * Stands in for the calendar and the time list while they cannot render yet. Sized as the
 * calendar at each cell size (`CELL_SIZE`), which always shows six weeks (`fixedWeeks`).
 */
export function SlotPickerSkeleton() {
  return (
    <div aria-busy="true" className={PICKER_GRID}>
      <div className={CALENDAR_CELL}>
        <div
          className={cn(
            'h-90.5 w-82 sm:h-102.5 sm:w-96 lg:h-114.5 lg:w-110',
            'animate-pulse rounded-xl bg-muted',
          )}
        />
      </div>
      <BookingCardSection className={TIMES_CELL}>
        <DayTimesSkeleton />
      </BookingCardSection>
    </div>
  )
}

/**
 * Calendar at its own width, the times in the rest of the row (at least 12rem), divided by a
 * line as the card's sections are; stacked on phones.
 */
const PICKER_GRID = 'grid md:grid-cols-[auto_minmax(12rem,1fr)]'

/**
 * Pads the calendar so that, with its own padding, its days line up with the card's other
 * sections (`BookingCardSection`). Centred on phones.
 */
const CALENDAR_CELL = 'flex justify-center p-1 sm:p-3'

/**
 * The times beside the calendar from `md` up, below it on phones. No right padding there: the
 * list pads itself (`pr-6` in DayTimes), so its scrollbar runs along the card's edge while the
 * times end as far from it as the other sections.
 */
const TIMES_CELL = cn('flex min-w-0 flex-col md:pr-0', 'border-t md:border-t-0 md:border-l')

/**
 * Day cells of 40px on phones, growing with the screen.
 */
const CELL_SIZE = cn(
  '[--cell-size:--spacing(10)] sm:[--cell-size:--spacing(12)]',
  'lg:[--cell-size:--spacing(14)]',
)

/** Days with free times: tinted and bold (the selected day's own colours still win). */
const BOOKABLE_DAY = '[&>button]:bg-primary/10 [&>button]:font-semibold [&>button]:text-primary'

const noop = () => {
  return () => {}
}
