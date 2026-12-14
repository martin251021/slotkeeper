import type { ComponentProps } from 'react'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'

// No 'use client': the page renders these on the server, the picker and the form on the client.

/** The one card that holds the whole booking: the owner's header, then the picker or the form. */
export function BookingCard({ className, ...props }: ComponentProps<typeof Card>) {
  return <Card className={cn('gap-0 py-0', className)} {...props} />
}

/** A section of the booking card, padded so the edges of all its sections line up. */
export function BookingCardSection({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-4 sm:p-6', className)} {...props} />
}
