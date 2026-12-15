import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { TextLink } from '@/components/text-link'
import { getMonthSlots, getPublicProfile } from '@/lib/api/public-booking'
import { LOCATION_LABELS } from '@/lib/profile'
import { parseMonth } from '@/lib/time/month'
import { BookingCard, BookingCardSection } from './_components/booking-card'
import { SlotPicker, SlotPickerSkeleton } from './_components/slot-picker'

export async function generateMetadata({ params }: PageProps<'/u/[slug]'>): Promise<Metadata> {
  const profile = await getPublicProfile((await params).slug)
  return { title: profile ? `Book a time with ${profile.name} · Slotkeeper` : 'Slotkeeper' }
}

export default function BookingPage({ params, searchParams }: PageProps<'/u/[slug]'>) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 py-12 sm:px-6">
      <Suspense fallback={<BookingSkeleton />}>
        <Booking params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  )
}

async function Booking({ params, searchParams }: PageProps<'/u/[slug]'>) {
  const [{ slug }, { month }] = await Promise.all([params, searchParams])
  // The profile is cached, so loading it before the slots costs little; its horizon bounds
  // the search for the next free time.
  const profile = await getPublicProfile(slug)
  if (!profile) notFound()
  const slots = await getMonthSlots(slug, parseMonth(month), profile.bookingHorizonDays)
  if (slots.status === 'not-found') notFound()

  return (
    <BookingCard>
      <BookingCardSection className="border-b">
        <header className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Book a time with</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">{profile.name}</h1>
          <p className="text-sm text-muted-foreground">
            {profile.slotDurationMinutes}-minute meeting
            {profile.locationKind && ` · ${LOCATION_LABELS[profile.locationKind]}`}
          </p>
          {slug === 'demo' && (
            <p className="mt-2 text-sm text-muted-foreground">
              This is a demo calendar. <TextLink href="/demo">See the owner&apos;s side</TextLink>
            </p>
          )}
        </header>
      </BookingCardSection>
      {slots.status === 'rate-limited' ? (
        <BookingCardSection>
          <p className="text-muted-foreground">
            Too many requests. Please wait a minute and reload the page.
          </p>
        </BookingCardSection>
      ) : (
        <SlotPicker
          slug={slug}
          month={slots.month}
          slots={slots.slots}
          nextSlot={slots.nextSlot}
          durationMinutes={profile.slotDurationMinutes}
          horizonDays={profile.bookingHorizonDays}
        />
      )}
    </BookingCard>
  )
}

function BookingSkeleton() {
  return (
    <BookingCard aria-busy="true">
      <BookingCardSection className="flex animate-pulse flex-col gap-2 border-b">
        <div className="h-4 w-28 rounded bg-muted" />
        <div className="h-8 w-56 rounded bg-muted" />
      </BookingCardSection>
      <SlotPickerSkeleton />
    </BookingCard>
  )
}
