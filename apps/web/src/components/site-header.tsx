import type { ReactNode } from 'react'
import { LogoLink } from '@/components/logo'

/** Same size on every page, so the logo does not move between pages. */
export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-6">
        <LogoLink />
        {children}
      </div>
    </header>
  )
}
