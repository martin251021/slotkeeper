import { ClerkProvider } from '@clerk/nextjs'
import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import Link from 'next/link'
import { CLERK_URLS, signInEnabled } from '@/lib/clerk'
import './globals.css'

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
})

export const metadata: Metadata = {
  title: 'Slotkeeper',
  description: 'Share your availability, let people book a slot — never double-booked.',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {signInEnabled ? <ClerkProvider {...CLERK_URLS}>{children}</ClerkProvider> : children}
        <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
          <Link href="/privacy" className="hover:underline hover:underline-offset-4">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  )
}
