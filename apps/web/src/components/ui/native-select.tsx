import type * as React from 'react'
import { cn } from '@/lib/utils'

/** A plain <select> styled like Input; enough for short and long option lists alike. */
function NativeSelect({ className, ...props }: React.ComponentProps<'select'>) {
  return (
    <select
      data-slot="native-select"
      className={cn(
        'h-8 w-full min-w-0 px-2 py-1',
        'rounded-lg border border-input bg-transparent text-base md:text-sm dark:bg-input/30',
        'outline-none transition-colors',
        'focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20',
        className,
      )}
      {...props}
    />
  )
}

export { NativeSelect }
