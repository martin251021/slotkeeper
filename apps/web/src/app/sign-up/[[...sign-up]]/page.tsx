import { SignUp } from '@clerk/nextjs'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { signInEnabled } from '@/lib/clerk'

export const metadata: Metadata = { title: 'Sign up · Slotkeeper' }

export default function SignUpPage() {
  if (!signInEnabled) notFound()
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <Suspense>
        <SignUp />
      </Suspense>
    </main>
  )
}
