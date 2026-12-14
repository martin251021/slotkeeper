'use client'

import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { type ComponentProps, useEffect, useRef } from 'react'
import {
  type Chevron,
  type DayButton,
  DayPicker,
  getDefaultClassNames,
  type Root,
} from 'react-day-picker'
import { Button, buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

// shadcn's Calendar (react-day-picker), cut down to a single month with a label caption:
// no ranges, dropdowns or week numbers. Today is marked with a dot under the number.

function Calendar({ className, classNames, components, ...props }: CalendarProps) {
  const defaults = getDefaultClassNames()

  return (
    <DayPicker
      className={cn(
        'group/calendar bg-background p-2',
        '[--cell-radius:var(--radius-md)] [--cell-size:--spacing(8)]',
        // The month row stays this height however large the days grow.
        '[--caption-size:--spacing(8)]',
        className,
      )}
      classNames={{
        root: cn('w-fit', defaults.root),
        months: cn('relative flex flex-col gap-4', defaults.months),
        month: cn('flex w-full flex-col gap-6', defaults.month),
        nav: cn(
          'absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1',
          defaults.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-(--caption-size) p-0 select-none aria-disabled:opacity-50',
          defaults.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: 'ghost' }),
          'size-(--caption-size) p-0 select-none aria-disabled:opacity-50',
          defaults.button_next,
        ),
        month_caption: cn(
          'flex h-(--caption-size) w-full items-center justify-center px-(--caption-size)',
          defaults.month_caption,
        ),
        caption_label: cn('text-sm font-medium select-none', defaults.caption_label),
        month_grid: cn('w-full border-collapse', defaults.month_grid),
        weekdays: cn('flex', defaults.weekdays),
        weekday: cn(
          'flex-1 text-[0.8rem] font-normal text-muted-foreground select-none',
          defaults.weekday,
        ),
        week: cn('mt-1 flex w-full gap-1', defaults.week),
        day: cn('relative aspect-square w-full p-0 text-center select-none', defaults.day),
        today: defaults.today,
        outside: cn('text-muted-foreground', defaults.outside),
        // Muted, not faded: today's dot must stay visible on a day without free times.
        disabled: cn('text-muted-foreground', defaults.disabled),
        hidden: cn('invisible', defaults.hidden),
        ...classNames,
      }}
      components={{
        Root: CalendarRoot,
        Chevron: CalendarChevron,
        DayButton: CalendarDayButton,
        ...components,
      }}
      {...props}
    />
  )
}

type CalendarProps = ComponentProps<typeof DayPicker>

function CalendarRoot({ className, rootRef, ...props }: ComponentProps<typeof Root>) {
  return <div data-slot="calendar" ref={rootRef} className={className} {...props} />
}

function CalendarChevron({ className, orientation, ...props }: ComponentProps<typeof Chevron>) {
  const Icon = orientation === 'left' ? ChevronLeftIcon : ChevronRightIcon
  return <Icon className={cn('size-4', className)} {...props} />
}

function CalendarDayButton({ className, day, modifiers, ...props }: DayButtonProps) {
  const defaults = getDefaultClassNames()

  // Keeps the keyboard focus on the day react-day-picker moves it to.
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (modifiers.focused) ref.current?.focus()
  }, [modifiers.focused])

  return (
    <Button
      ref={ref}
      // No variant: days have no hover background, only the selected day is filled.
      variant={null}
      size="icon"
      data-day={day.isoDate}
      data-selected={modifiers.selected}
      data-today={modifiers.today}
      className={cn(
        'relative flex aspect-square size-auto w-full min-w-(--cell-size)',
        'rounded-(--cell-radius) border-0 leading-none font-normal',
        'data-[selected=true]:bg-primary data-[selected=true]:text-primary-foreground',
        // Days that cannot be picked are muted by the cell (`disabled`), not faded like a button.
        'disabled:opacity-100',
        // The dot for today, in the text colour so it also shows on the selected day. Halfway
        // between the number (~10px tall, centred) and the cell's edge: its centre at 25% less
        // half the number's height, so its bottom at 25% less 4px, at every cell size.
        'data-[today=true]:after:absolute data-[today=true]:after:bottom-[calc(25%-4px)]',
        'data-[today=true]:after:size-1 data-[today=true]:after:rounded-full',
        'data-[today=true]:after:bg-current',
        defaults.day_button,
        className,
      )}
      {...props}
    />
  )
}

type DayButtonProps = ComponentProps<typeof DayButton>

export { Calendar, CalendarDayButton }
