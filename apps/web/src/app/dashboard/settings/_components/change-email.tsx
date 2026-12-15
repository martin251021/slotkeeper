'use client'

import { useClerk } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'

/**
 * The email belongs to the Clerk account, so it is changed there (with Clerk's verification);
 * the API stores the new address on the owner's next request.
 */
export function ChangeEmail() {
  const { openUserProfile } = useClerk()
  return (
    <Button type="button" variant="outline" onClick={() => openUserProfile()}>
      Change email
    </Button>
  )
}
