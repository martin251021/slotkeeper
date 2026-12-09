'use client'

import { useState, useSyncExternalStore } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { Slot } from '@/lib/api'
import { dayKey, formatDay, formatMonths, formatTime, monthOf } from '@/lib/local-time'
import { cn } from '@/lib/utils'
import { BookingForm } from './booking-form'

type Props = { slug: string; slots: Slot[]; durationMinutes: number }

/**
 * Lists the slots by day in the guest's own time zone. The server does not
 * know that zone, so this renders on the client only (a skeleton before that).
 */
export function SlotPicker({ slug, slots, durationMinutes }: Props) {
  const isClient = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  )
  const [day, setDay] = useState<string | null>(null)
  const [startsAt, setStartsAt] = useState<string | null>(null)

  if (!isClient) return <div className="h-64 animate-pulse rounded-xl bg-muted" />

  // Checked first: after a booking the slot leaves the list, but its confirmation must stay.
  if (startsAt) {
    const slot = slots.find((s) => s.startsAt === startsAt) ?? {
      startsAt,
      endsAt: new Date(Date.parse(startsAt) + durationMinutes * 60_000).toISOString(),
    }
    return <BookingForm slug={slug} slot={slot} onBack={() => setStartsAt(null)} />
  }

  if (slots.length === 0) {
    return (
      <Card>
        <CardContent className="text-muted-foreground">
          There are no free times in the next two weeks.
        </CardContent>
      </Card>
    )
  }

  const byDay = groupByDay(slots)
  const selectedDay = day && byDay.has(day) ? day : byDay.keys().next().value
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
  const days = [...byDay.keys()]

  return (
    <section className="flex flex-col gap-6" aria-label="Choose a time">
      <div className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">{formatMonths(days[0], days[days.length - 1])}</h2>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {days.map((key, i) => (
            <button
              key={key}
              type="button"
              onClick={() => setDay(key)}
              aria-pressed={key === selectedDay}
              className={cn(
                'flex min-w-16 shrink-0 flex-col items-center',
                'rounded-lg border px-3 py-2 text-sm transition-colors',
                key === selectedDay
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'hover:bg-muted',
              )}
            >
              {/* Name the month where it changes, e.g. "Fri 1 Jan" after "Thu 31". */}
              {formatDay(key, i > 0 && monthOf(key) !== monthOf(days[i - 1]))}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {(selectedDay ? (byDay.get(selectedDay) ?? []) : []).map((slot) => (
          <Button
            key={slot.startsAt}
            variant="outline"
            size="lg"
            onClick={() => setStartsAt(slot.startsAt)}
          >
            {formatTime(slot.startsAt)}
          </Button>
        ))}
      </div>

      <p className="text-xs text-muted-foreground">
        {durationMinutes}-minute slots · times shown in {timeZone}
      </p>
    </section>
  )
}

/** Slots by local day, in order. (Not `Map.groupBy`: it is missing in Safari before 17.4.) */
const groupByDay = (slots: Slot[]): Map<string, Slot[]> => {
  const byDay = new Map<string, Slot[]>()
  for (const slot of slots) {
    const key = dayKey(slot.startsAt)
    const list = byDay.get(key)
    if (list) list.push(slot)
    else byDay.set(key, [slot])
  }
  return byDay
}

const noop = () => {
  return () => {}
}
