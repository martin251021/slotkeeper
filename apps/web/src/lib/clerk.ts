import { auth } from '@clerk/nextjs/server'

/**
 * Both keys are needed: Clerk's proxy fails on every request with the publishable key alone.
 * Server only (also in proxy.ts): client code does not see the secret key.
 */
export const signInEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
)

export const CLERK_URLS = {
  signInUrl: '/sign-in',
  signUpUrl: '/sign-up',
  signInFallbackRedirectUrl: '/dashboard',
  signUpFallbackRedirectUrl: '/dashboard',
} as const

/** Reads the request's cookies, so render it behind <Suspense> to keep the rest static. */
export const isSignedIn = async (): Promise<boolean> => {
  if (!signInEnabled) return false
  const { isAuthenticated } = await auth()
  return isAuthenticated
}
