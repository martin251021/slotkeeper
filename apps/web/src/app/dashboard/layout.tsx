import { UserButton } from '@clerk/nextjs'
import { SiteHeader } from '@/components/site-header'
import { signInEnabled } from '@/lib/clerk'

/** The site header above every page of the owner area, with the owner's user menu. */
export default function Layout({ children }: LayoutProps<'/dashboard'>) {
  return (
    <>
      {/* Without Clerk there is no ClerkProvider, and the pages answer 404 anyway. */}
      <SiteHeader>{signInEnabled && <UserButton />}</SiteHeader>
      {children}
    </>
  )
}
