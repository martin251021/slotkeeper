'use client'

import { Check } from 'lucide-react'
import { usePathname } from 'next/navigation'
import { Fragment } from 'react'
import { cn } from '@/lib/utils'

const STEPS = [
  { path: '/onboarding', label: 'Profile' },
  { path: '/onboarding/hours', label: 'Hours' },
  { path: '/onboarding/share', label: 'Share' },
] as const

/**
 * The onboarding steps above the card: done ones with a check, the current one filled.
 * It lives in the layout, so it stays in place while the pages change; the current step
 * comes from the URL.
 */
export function OnboardingSteps() {
  const pathname = usePathname()
  const currentIndex = STEPS.findIndex((step) => step.path === pathname)
  return (
    <ol aria-label="Onboarding steps" className="flex items-center gap-2 text-sm">
      {STEPS.map((step, index) => {
        const done = index < currentIndex
        const active = index === currentIndex
        return (
          <Fragment key={step.path}>
            {index > 0 && <li aria-hidden className="h-px flex-1 bg-border" />}
            <li aria-current={active ? 'step' : undefined} className="flex items-center gap-2">
              <span
                className={cn(
                  'flex size-6 items-center justify-center rounded-full text-xs font-medium',
                  done || active
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-input text-muted-foreground',
                  active && 'ring-2 ring-primary/30 ring-offset-2 ring-offset-background',
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden /> : index + 1}
              </span>
              <span className={active ? 'font-medium' : 'text-muted-foreground'}>
                {step.label}
                {done && <span className="sr-only"> (done)</span>}
              </span>
            </li>
          </Fragment>
        )
      })}
    </ol>
  )
}
