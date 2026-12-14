import { clerkMiddleware } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'
import { CLERK_URLS, signInEnabled } from '@/lib/clerk'

/**
 * Makes the Clerk session available to auth() in Server Components and Server Actions.
 * It does not protect routes itself: each owner page checks the session (see lib/api/owner.ts).
 */
export default signInEnabled
  ? clerkMiddleware({ signInUrl: CLERK_URLS.signInUrl, signUpUrl: CLERK_URLS.signUpUrl })
  : () => NextResponse.next()

export const config = {
  matcher: [
    // Everything except Next.js internals and static files (Clerk's recommended matcher).
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
    '/__clerk/(.*)',
  ],
}
