import { auth } from '@clerk/nextjs/server'

/**
 * Owner sign-in (Clerk) is on only when both Clerk keys are set. Without them the app runs
 * with the public pages only, e.g. after a fresh clone or in Vercel previews. Both are
 * needed: Clerk's proxy fails on every request when it has the publishable key alone.
 * Use it on the server only (also in proxy.ts): client code does not see the secret key.
 */
export const signInEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
)

/** Where Clerk sends people; shared by the proxy (server redirects) and ClerkProvider. */
export const CLERK_URLS = {
  signInUrl: '/sign-in',
  signUpUrl: '/sign-up',
  signInFallbackRedirectUrl: '/dashboard',
  signUpFallbackRedirectUrl: '/dashboard',
} as const

/**
 * Whether an owner is signed in, for pages that only change their links (e.g. home).
 * It reads the request's cookies, so render it behind <Suspense> to keep the rest static.
 */
export const isSignedIn = async (): Promise<boolean> => {
  if (!signInEnabled) return false
  const { isAuthenticated } = await auth()
  return isAuthenticated
}
