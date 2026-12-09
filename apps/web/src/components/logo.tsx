import Link from 'next/link'
import type { ComponentProps } from 'react'

/**
 * The Slotkeeper mark: two time slots, one booked (filled) and one free. It draws in the
 * text colour (currentColor), so it follows the colour scheme; size it with className.
 * Keep it in sync with app/icon.svg, the favicon.
 */
export function LogoMark(props: ComponentProps<'svg'>) {
  return (
    <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden {...props}>
      <rect x="10" y="5" width="18" height="9" rx="4.5" />
      <rect
        x="5.25"
        y="18.25"
        width="16.5"
        height="8.5"
        rx="4.25"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      />
    </svg>
  )
}

/** The mark and the name, linking to the home page; for page headers. */
export function LogoLink() {
  return (
    <Link href="/" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <LogoMark className="size-6" />
      Slotkeeper
    </Link>
  )
}
