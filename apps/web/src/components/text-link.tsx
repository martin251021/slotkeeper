import Link from 'next/link'
import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

/** For a link that looks like a button, use ButtonLink. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn('font-medium text-foreground underline underline-offset-4', className)}
      {...props}
    />
  )
}
