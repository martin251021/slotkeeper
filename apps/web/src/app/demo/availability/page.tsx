import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { PageSkeleton } from '@/components/page-skeleton'
import { getDemoAvailability, getDemoProfile } from '@/lib/api/demo'
import { AvailabilityCard } from '../../dashboard/_components/availability-card'

export const metadata: Metadata = { title: 'Available hours · Demo · Slotkeeper' }

/** The demo owner's weekly hours in the editor. It can be tried out, but not saved. */
export default function DemoAvailabilityPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Link href="/demo" className="text-sm text-muted-foreground hover:underline">
        ← Demo dashboard
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <Availability />
      </Suspense>
    </main>
  )
}

async function Availability() {
  const [profile, rules] = await Promise.all([getDemoProfile(), getDemoAvailability()])
  return <AvailabilityCard timezone={profile.timezone} rules={rules} demo />
}
