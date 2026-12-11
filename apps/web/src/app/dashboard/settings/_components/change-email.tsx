'use client'

import { useClerk } from '@clerk/nextjs'
import { Button } from '@/components/ui/button'

/**
 * The email is the primary email of the Clerk account, so it is changed there (with Clerk's
 * verification). This opens the same dialog as "Manage account" in the user menu; the API
 * stores the new address on the owner's next request.
 */
export function ChangeEmail() {
  const { openUserProfile } = useClerk()
  return (
    <Button type="button" variant="outline" onClick={() => openUserProfile()}>
      Change email
    </Button>
  )
}
