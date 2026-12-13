import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { LOCATION_LABELS } from '@/lib/profile'
import { getPublicProfile, getUpcomingSlots } from '@/lib/public-booking'
import { SlotPicker } from './_components/slot-picker'

export async function generateMetadata({ params }: PageProps<'/u/[slug]'>): Promise<Metadata> {
  const profile = await getPublicProfile((await params).slug)
  return { title: profile ? `Book a time with ${profile.name} · Slotkeeper` : 'Slotkeeper' }
}

export default function BookingPage({ params }: PageProps<'/u/[slug]'>) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6">
      <Suspense fallback={<BookingSkeleton />}>
        <Booking params={params} />
      </Suspense>
    </main>
  )
}

async function Booking({ params }: Pick<PageProps<'/u/[slug]'>, 'params'>) {
  const { slug } = await params
  const [profile, slots] = await Promise.all([getPublicProfile(slug), getUpcomingSlots(slug)])
  if (!profile || slots.status === 'not-found') notFound()

  return (
    <>
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Book a time with</p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">{profile.name}</h1>
        <p className="text-sm text-muted-foreground">
          {profile.slotDurationMinutes}-minute meeting
          {profile.locationKind && ` · ${LOCATION_LABELS[profile.locationKind]}`}
        </p>
        {slug === 'demo' && (
          <p className="mt-2 text-sm text-muted-foreground">
            This is a demo calendar.{' '}
            <Link href="/demo" className="font-medium text-foreground underline underline-offset-4">
              See the owner&apos;s side
            </Link>
          </p>
        )}
      </header>
      {slots.status === 'rate-limited' ? (
        <Card>
          <CardContent className="text-muted-foreground">
            Too many requests. Please wait a minute and reload the page.
          </CardContent>
        </Card>
      ) : (
        <SlotPicker slug={slug} slots={slots.slots} durationMinutes={profile.slotDurationMinutes} />
      )}
    </>
  )
}

function BookingSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-8" aria-busy="true">
      <div className="flex flex-col gap-2">
        <div className="h-4 w-28 rounded bg-muted" />
        <div className="h-8 w-56 rounded bg-muted" />
      </div>
      <div className="h-64 rounded-xl bg-muted" />
    </div>
  )
}
