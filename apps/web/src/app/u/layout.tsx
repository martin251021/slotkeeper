import Link from 'next/link'
import { LogoMark } from '@/components/logo'

/** No site header on purpose: the logo would lead guests away from the owner's booking page. */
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
