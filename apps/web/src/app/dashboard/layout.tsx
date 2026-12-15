import { UserButton } from '@clerk/nextjs'
import { SiteHeader } from '@/components/site-header'
import { signInEnabled } from '@/lib/clerk'

export default function Layout({ children }: LayoutProps<'/dashboard'>) {
  return (
    <>
      {/* Without Clerk there is no ClerkProvider, and the pages answer 404 anyway. */}
      <SiteHeader>{signInEnabled && <UserButton />}</SiteHeader>
      {children}
    </>
  )
}
