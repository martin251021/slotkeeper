import { UserButton } from '@clerk/nextjs'
import { ButtonLink } from '@/components/button-link'
import { Skeleton } from '@/components/ui/skeleton'
import { isSignedIn } from '@/lib/clerk'

/**
 * The home page parts that depend on the Clerk session. They read cookies, so the page
 * renders them behind <Suspense> with the matching fallback and the rest stays static.
 */

/** Header actions: sign in / get started, or the dashboard and the user menu. */
export async function HeaderActions() {
  if (await isSignedIn()) {
    return (
      <div className="flex items-center gap-3">
        <ButtonLink href="/dashboard" variant="ghost">
          Dashboard
        </ButtonLink>
        <UserButton />
      </div>
    )
  }
  return (
    <div className="flex items-center gap-2">
      <ButtonLink href="/sign-in" variant="ghost">
        Sign in
      </ButtonLink>
      <ButtonLink href="/sign-up">Get started</ButtonLink>
    </div>
  )
}

export function HeaderActionsFallback() {
  return <Skeleton className="h-8 w-40" />
}

/** The main call to action: create a booking page, or go back to it when signed in. */
export async function PrimaryAction() {
  const signedIn = await isSignedIn()
  return (
    <ButtonLink href={signedIn ? '/dashboard' : '/sign-up'} size="lg">
      {signedIn ? 'Go to your dashboard' : 'Create your booking page'}
    </ButtonLink>
  )
}

export function PrimaryActionFallback() {
  return <Skeleton className="h-9 w-48 rounded-lg" />
}
