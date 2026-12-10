'use client'

import { ArrowLeft } from 'lucide-react'
import { useActionState, useState, useTransition } from 'react'
import { ButtonLink } from '@/components/button-link'
import { Button } from '@/components/ui/button'
import { dayProblem, WEEKDAYS, type WeeklyWindow, type Window } from '@/lib/schedule'
import { finishOnboarding, type ScheduleState, saveSchedule } from '../actions'
import { DayRow } from './day-row'
import { copyMondayToWeekdays, sameWeek, toRules, toWeek, type Week } from './week'

type Props = {
  initial: WeeklyWindow[]
  /** The initial hours are a suggestion that is not saved yet. */
  suggested: boolean
  /** The read-only demo: the week can be edited, but Save stays disabled. */
  demo?: boolean
  /** Onboarding step 2: Save needs at least one window, then opens the last step; Back opens step 1. */
  onboarding?: boolean
}

/** The weekly schedule: the week being edited, and saving it as a whole. */
export function AvailabilityEditor({
  initial,
  suggested,
  demo = false,
  onboarding = false,
}: Props) {
  const [week, setWeek] = useState<Week>(() => toWeek(initial))
  // What the API has: the loaded schedule, or the last one saved here. A suggestion is unsaved.
  const [loaded] = useState<Week | null>(() => (suggested ? null : toWeek(initial)))
  const [state, save, pending] = useActionState<ScheduleState, WeeklyWindow[]>(
    onboarding ? finishOnboarding : saveSchedule,
    { status: 'idle' },
  )
  const [, startTransition] = useTransition()

  const saved = state.status === 'saved' ? toWeek(state.rules) : loaded
  const problems = week.map(dayProblem)
  const dirty = !saved || !sameWeek(week, saved)
  // Onboarding cannot finish with an empty week; later an empty week is a vacation.
  const emptyOnboarding = onboarding && week.every((windows) => windows.length === 0)

  const updateDay = (day: number, windows: Window[]) =>
    setWeek((current) => current.map((w, i) => (i === day ? windows : w)))

  const onSave = () => {
    if (demo) return
    const rules = toRules(week)
    startTransition(() => save(rules))
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="flex flex-col divide-y">
        {WEEKDAYS.map(({ name, short }, day) => (
          <DayRow
            key={name}
            name={name}
            short={short}
            windows={week[day]}
            problem={problems[day]}
            onChange={(windows) => updateDay(day, windows)}
          />
        ))}
      </ul>

      <div className="flex flex-wrap items-center gap-2">
        {onboarding && (
          <ButtonLink href="/onboarding" variant="outline">
            <ArrowLeft aria-hidden />
            Back
          </ButtonLink>
        )}
        <Button
          type="button"
          onClick={onSave}
          disabled={demo || pending || problems.some(Boolean) || !dirty || emptyOnboarding}
        >
          {pending ? 'Saving…' : onboarding ? 'Save and continue' : 'Save hours'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() => setWeek(copyMondayToWeekdays)}
        >
          Copy Monday to Tue–Fri
        </Button>
      </div>

      <p aria-live="polite" className="text-sm">
        {demo && (
          <span className="text-muted-foreground">
            Try changing the hours. Saving is off in the demo.
          </span>
        )}
        {emptyOnboarding && (
          <span className="text-muted-foreground">Add at least one time window to continue.</span>
        )}
        {suggested && saved === null && !pending && !emptyOnboarding && (
          <span className="text-muted-foreground">
            Suggested hours. Save them to let guests book you.
          </span>
        )}
        {state.status === 'saved' && !dirty && !pending && (
          <span className="text-muted-foreground">
            Saved. Your booking page offers these hours.
          </span>
        )}
        {state.status === 'error' && !pending && (
          <span className="text-destructive">{state.message}</span>
        )}
      </p>
    </div>
  )
}
