import { SignIn } from '@clerk/nextjs'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { signInEnabled } from '@/lib/clerk'

export const metadata: Metadata = { title: 'Sign in · Slotkeeper' }

/** The catch-all segment lets Clerk's form use sub-paths (e.g. /sign-in/factor-one). */
export default function SignInPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <Suspense>
        <SignIn />
      </Suspense>
    </main>
  )
}
