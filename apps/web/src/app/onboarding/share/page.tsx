import { ExternalLink } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Suspense } from 'react'
import { ButtonLink } from '@/components/button-link'
import { CopyLink } from '@/components/copy-link'
import { PageSkeleton } from '@/components/page-skeleton'
import { SignInUnavailable } from '@/components/sign-in-unavailable'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getOwnerProfile } from '@/lib/api/owner'
import { siteOrigin } from '@/lib/site'

export const metadata: Metadata = { title: 'Share your booking page · Slotkeeper' }

/**
 * Onboarding step 3: the link to share. Onboarding is finished already (step 2 saved the
 * hours), so leaving here is fine: the dashboard shows the same link.
 */
export default function OnboardingSharePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OnboardingShare />
    </Suspense>
  )
}

async function OnboardingShare() {
  // Signed-out visitors are sent to sign-in here; owners who skipped a step back to it.
  const result = await getOwnerProfile()
  if (result.status === 'unavailable') return <SignInUnavailable />
  if (result.status === 'needs-profile') redirect('/onboarding')
  if (result.status === 'needs-hours') redirect('/onboarding/hours')

  const path = `/u/${result.profile.slug}`
  const url = `${await siteOrigin()}${path}`
  return (
    <Card>
      <CardHeader>
        <CardTitle>Your booking page is ready</CardTitle>
        <CardDescription>Send this link to anyone who wants to book you.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <CopyLink url={url} label="Booking page link" />
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/dashboard">Go to dashboard</ButtonLink>
          <ButtonLink href={path} target="_blank" variant="outline">
            Open page
            <ExternalLink aria-hidden />
          </ButtonLink>
        </div>
      </CardContent>
    </Card>
  )
}
