import type * as React from 'react'
import { cn } from '@/lib/utils'

/** A pulsing placeholder block; size it with className. */
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn(
        'rounded-md bg-foreground/10',
        'animate-pulse motion-reduce:animate-none',
        className,
      )}
      {...props}
    />
  )
}

export { Skeleton }
