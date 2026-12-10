import { UserButton } from '@clerk/nextjs'
import { notFound } from 'next/navigation'
import { SiteHeader } from '@/components/site-header'
import { signInEnabled } from '@/lib/clerk'
import { OnboardingSteps } from './_components/onboarding-steps'

/**
 * The frame of every onboarding step: the site header with the owner's user menu (to sign
 * out), and the steps above the page's card. All steps share one width and start at the top,
 * so the steps do not move between pages whose cards differ in size.
 */
export default function Layout({ children }: LayoutProps<'/onboarding'>) {
  // Owner sign-in is off without Clerk (and there is no ClerkProvider for UserButton).
  if (!signInEnabled) notFound()
  return (
    <>
      <SiteHeader>
        <UserButton />
      </SiteHeader>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
        <OnboardingSteps />
        {children}
      </main>
    </>
  )
}
