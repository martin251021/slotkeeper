import { CalendarCheck, Clock, Share2 } from 'lucide-react'
import Link from 'next/link'
import { Suspense } from 'react'
import { ButtonLink } from '@/components/button-link'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { signInEnabled } from '@/lib/clerk'
import { cn } from '@/lib/utils'
import {
  HeaderActions,
  HeaderActionsFallback,
  PrimaryAction,
  PrimaryActionFallback,
} from './_components/home-auth'

const STEPS = [
  {
    icon: Clock,
    title: 'Set your weekly hours',
    description: 'Pick the days and times you are free, in your own time zone.',
  },
  {
    icon: Share2,
    title: 'Share your link',
    description: 'Send people your booking page; they see the times in their own time zone.',
  },
  {
    icon: CalendarCheck,
    title: 'Get booked',
    description: 'Guests pick a free slot without signing up, and both of you get an email.',
  },
]

export default function Home() {
  return (
    <>
      <header
        className={cn(
          'mx-auto flex w-full max-w-4xl items-center justify-between gap-4',
          'px-6 py-4',
        )}
      >
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Slotkeeper
        </Link>
        {signInEnabled && (
          <Suspense fallback={<HeaderActionsFallback />}>
            <HeaderActions />
          </Suspense>
        )}
      </header>

      <main
        className={cn(
          'mx-auto flex w-full max-w-4xl flex-1 flex-col gap-20',
          'px-6 py-16 sm:py-24',
        )}
      >
        <section className="flex max-w-2xl flex-col gap-6">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Share a link. Let people book your time.
          </h1>
          <p className="text-lg text-pretty text-muted-foreground">
            Set your weekly hours once. Guests pick a free slot in their own time zone, with no
            account needed, and you both get an email.
          </p>
          <div className="flex flex-wrap gap-3">
            {signInEnabled && (
              <Suspense fallback={<PrimaryActionFallback />}>
                <PrimaryAction />
              </Suspense>
            )}
            <ButtonLink href="/u/demo" variant="outline" size="lg">
              Try the demo calendar
            </ButtonLink>
            <ButtonLink href="/demo" variant="ghost" size="lg">
              View the demo dashboard
            </ButtonLink>
          </div>
        </section>

        <section aria-labelledby="how-it-works" className="flex flex-col gap-6">
          <h2 id="how-it-works" className="text-xl font-semibold tracking-tight">
            How it works
          </h2>
          <ol className="grid gap-4 sm:grid-cols-3">
            {STEPS.map(({ icon: Icon, title, description }, index) => (
              <li key={title}>
                <Card className="h-full">
                  <CardHeader className="gap-2">
                    <Icon aria-hidden className="mb-2 size-6" />
                    <CardTitle className="text-lg">
                      {index + 1}. {title}
                    </CardTitle>
                    <CardDescription>{description}</CardDescription>
                  </CardHeader>
                </Card>
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  )
}
