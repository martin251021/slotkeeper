import Link from 'next/link'
import { Suspense } from 'react'
import { getApiHealth } from '@/lib/api'
import { signInEnabled } from '@/lib/clerk'

async function ApiStatus() {
  const { ok } = await getApiHealth()
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`size-2 rounded-full ${ok ? 'bg-emerald-500' : 'bg-red-500'}`} />
      API {ok ? 'online' : 'unreachable'}
    </span>
  )
}

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <h1 className="text-4xl font-semibold tracking-tight">Slotkeeper</h1>
      <p className="text-lg text-zinc-600 dark:text-zinc-400">
        Share your availability, let people book a slot — and never get double-booked.
      </p>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
        <Link href="/u/demo" className="underline underline-offset-4">
          Try the demo calendar
        </Link>
        <Link href="/demo" className="underline underline-offset-4">
          View the demo dashboard
        </Link>
        {/* The dashboard sends signed-out visitors to sign-in first. */}
        {signInEnabled && (
          <Link href="/dashboard" className="underline underline-offset-4">
            Create your own booking page
          </Link>
        )}
      </div>
      <p className="text-sm text-zinc-500">
        <Suspense fallback={<span>Checking API…</span>}>
          <ApiStatus />
        </Suspense>
      </p>
    </main>
  )
}
