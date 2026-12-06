import { ClerkProvider } from '@clerk/nextjs'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import Link from 'next/link'
import type { ComponentProps } from 'react'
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

// Colours the browser UI on mobile (address bar, status bar) to match --background;
// keep the hex values in sync with it in globals.css.
export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0a' },
  ],
}

// Same colour as the ring around our cards (`ring-foreground/10` in Card).
const cardBorder = 'color-mix(in oklab, var(--foreground) 10%, transparent)'

// Clerk's components read our CSS variables, so they switch with the device setting too.
const clerkAppearance = {
  variables: {
    colorPrimary: 'var(--primary)',
    colorPrimaryForeground: 'var(--primary-foreground)',
    colorDanger: 'var(--destructive)',
    colorBackground: 'var(--card)',
    colorForeground: 'var(--card-foreground)',
    colorMuted: 'var(--muted)',
    colorMutedForeground: 'var(--muted-foreground)',
    colorNeutral: 'var(--foreground)',
    colorInput: 'var(--background)',
    colorInputForeground: 'var(--foreground)',
    // Clerk derives its borders from this at 3–28 % opacity, so it needs a solid colour:
    // --border is itself translucent in dark mode and the borders would disappear.
    colorBorder: 'var(--foreground)',
    colorRing: 'var(--ring)',
    colorModalBackdrop: 'oklch(0 0 0 / 50%)',
    fontFamily: 'var(--font-geist-sans)',
    borderRadius: 'var(--radius)',
  },
  elements: {
    // The lines between rows in the profile modal and the "or" divider on sign-in.
    profileSection: { borderColor: cardBorder },
    dividerLine: { backgroundColor: cardBorder },
  },
} satisfies ComponentProps<typeof ClerkProvider>['appearance']

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {signInEnabled ? (
          <ClerkProvider {...CLERK_URLS} appearance={clerkAppearance}>
            {children}
          </ClerkProvider>
        ) : (
          children
        )}
        <footer className="px-6 py-6 text-center text-xs text-muted-foreground">
          <Link href="/privacy" className="hover:underline hover:underline-offset-4">
            Privacy
          </Link>
        </footer>
      </body>
    </html>
  )
}
