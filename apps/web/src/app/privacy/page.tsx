import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Privacy · Slotkeeper',
  description: 'What data Slotkeeper collects, why, and who processes it.',
}

const CONTACT = 'privacy@slotkeeper.dev'
const UPDATED = '9 December 2026'

/** Privacy notice; linked from the footer and from the Google sign-in consent screen. */
export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-16">
      <article className="flex flex-col gap-4 text-sm leading-6 text-foreground/80">
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Privacy</h1>
        <p className="text-muted-foreground">Last updated {UPDATED}</p>

        <p>
          Slotkeeper is a personal portfolio project: calendar owners share their availability, and
          guests book a time on the owner&apos;s public page. This page explains what data that
          takes and what happens to it.
        </p>

        <Section title="What is collected">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Owners:</strong> name, email address, the address of the booking page, time
              zone and booking settings. Sign-in is handled by Clerk, which also stores the sign-in
              method (email code, Google or GitHub) and technical sign-in data such as IP address
              and browser.
            </li>
            <li>
              <strong>Guests:</strong> name, email address, the booked time and the browser&apos;s
              time zone. Guests do not create an account.
            </li>
            <li>
              <strong>Technical logs:</strong> the hosting providers log requests, including IP
              addresses. The IP address is also used to limit how many bookings one visitor can make
              per minute.
            </li>
          </ul>
        </Section>

        <Section title="Why">
          <p>
            Only to run the service: to let owners sign in and manage their page, to let guests
            book, to email both sides when a booking is made or cancelled, and to keep the service
            secure. These emails are not sent for the demo calendar. There is no advertising, no
            tracking or analytics, and no data is sold. Cookies are used only to keep owners signed
            in.
          </p>
        </Section>

        <Section title="Who processes the data">
          <ul className="list-disc space-y-1 pl-5">
            <li>Clerk: owner sign-in (USA)</li>
            <li>Vercel: the website</li>
            <li>Render: the API (Frankfurt, EU)</li>
            <li>Neon: the database (Frankfurt, EU)</li>
            <li>Resend: booking emails (sent from Ireland, EU)</li>
            <li>Google or GitHub, if an owner chooses to sign in with them</li>
          </ul>
        </Section>

        <Section title="How long">
          <p>
            The demo calendar at{' '}
            <Link href="/u/demo" className="underline underline-offset-4">
              /u/demo
            </Link>{' '}
            is reset regularly, together with its bookings. The public demo dashboard shows bookings
            made there only with their time and status, never with the name or email. Owner
            accounts, their pages and bookings are kept until the owner asks for deletion. Bookings
            are deleted together with the owner&apos;s account.
          </p>
        </Section>

        <Section title="Your rights and contact">
          <p>
            You can ask what data is stored about you, have it corrected or deleted, by writing to{' '}
            <a href={`mailto:${CONTACT}`} className="underline underline-offset-4">
              {CONTACT}
            </a>
            . You can also complain to your data protection authority.
          </p>
        </Section>
      </article>
    </main>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="mt-4 text-lg font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  )
}
