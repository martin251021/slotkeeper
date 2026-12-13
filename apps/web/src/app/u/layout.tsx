import Link from 'next/link'
import { LogoMark } from '@/components/logo'

/**
 * No site header on purpose: the booking page belongs to the owner, and the logo would lead
 * guests away from booking. Slotkeeper is credited below the page instead, in a new tab.
 */
export default function Layout({ children }: LayoutProps<'/u'>) {
  return (
    <>
      {children}
      <p className="text-center text-xs text-muted-foreground">
        <Link
          href="/"
          target="_blank"
          className="inline-flex items-center gap-1 hover:underline hover:underline-offset-4"
        >
          Scheduling by <LogoMark className="size-3.5" /> Slotkeeper
        </Link>
      </p>
    </>
  )
}
