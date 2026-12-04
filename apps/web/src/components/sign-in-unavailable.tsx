import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Shown on owner pages when the API has owner sign-in switched off. */
export function SignInUnavailable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Owner accounts are not available right now</CardTitle>
        <CardDescription>Please try again later. Public booking pages still work.</CardDescription>
      </CardHeader>
    </Card>
  )
}
