import { UserButton } from '@clerk/nextjs'
import { ButtonLink } from '@/components/button-link'
import { Skeleton } from '@/components/ui/skeleton'
import { isSignedIn } from '@/lib/clerk'

/**
 * These read the Clerk session cookies, so the page renders them behind <Suspense> and the
 * rest stays static.
 */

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
