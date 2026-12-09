import type { ReactNode } from 'react'
import { LogoLink } from '@/components/logo'
import { cn } from '@/lib/utils'

/**
 * The header of every page: the logo on the left, optional actions on the right. It has the
 * same width and height everywhere, so the logo does not move between pages, and it sticks
 * to the top while the page scrolls.
 */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header
      className={cn(
        'sticky top-0 z-10',
        'border-b border-foreground/10 bg-background/80 backdrop-blur',
      )}
    >
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-6">
        <LogoLink />
        {children}
      </div>
    </header>
  )
}
