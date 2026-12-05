import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatWindows, MAX_WINDOWS_PER_DAY, type Window } from '@/lib/schedule'
import { TimeSelect } from './time-select'
import { END_TIMES, nextWindow, START_TIMES } from './week'

type Props = {
  name: string
  short: string
  windows: Window[]
  /** What is wrong with this day's windows, if anything. */
  problem?: string
  onChange: (windows: Window[]) => void
}

/** Another window fits after the last one: below the limit, and the day is not used up to 24:00. */
const canAddWindow = (windows: Window[]) =>
  windows.length > 0 &&
  windows.length < MAX_WINDOWS_PER_DAY &&
  windows.every((w) => w.endTime !== '24:00')

/** One weekday: on or off, its time ranges, and a button to add one more. */
export function DayRow({ name, short, windows, problem, onChange }: Props) {
  const update = (index: number, change: Partial<Window>) =>
    onChange(windows.map((w, i) => (i === index ? { ...w, ...change } : w)))

  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:gap-4">
      <label className="flex w-32 shrink-0 items-center gap-2 text-sm font-medium sm:h-8">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={windows.length > 0}
          onChange={(event) => onChange(event.target.checked ? [nextWindow([])] : [])}
        />
        {name}
      </label>

      <div className="flex flex-1 flex-col gap-2">
        {windows.length === 0 && (
          <p className="text-sm text-muted-foreground sm:leading-8">Unavailable</p>
        )}
        {windows.map((window, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: windows have no id; order is stable while editing
          <div key={index} className="flex items-center gap-2">
            <TimeSelect
              label={`${short} start ${index + 1}`}
              value={window.startTime}
              options={START_TIMES}
              onChange={(startTime) => update(index, { startTime })}
            />
            <span className="text-muted-foreground">–</span>
            <TimeSelect
              label={`${short} end ${index + 1}`}
              value={window.endTime}
              options={END_TIMES}
              onChange={(endTime) => update(index, { endTime })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Remove ${short} ${formatWindows([window])}`}
              onClick={() => onChange(windows.filter((_, i) => i !== index))}
            >
              <X />
            </Button>
          </div>
        ))}
        {canAddWindow(windows) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={() => onChange([...windows, nextWindow(windows)])}
          >
            <Plus /> Add hours
          </Button>
        )}
        {problem && (
          <p role="alert" className="text-sm text-destructive">
            {problem}
          </p>
        )}
      </div>
    </li>
  )
}
