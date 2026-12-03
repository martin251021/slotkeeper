import Link from 'next/link'
import { Suspense } from 'react'
import { getApiHealth } from '@/lib/api'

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
      <Link href="/u/demo" className="text-sm font-medium underline underline-offset-4">
        Try the demo calendar
      </Link>
      <p className="text-sm text-zinc-500">
        <Suspense fallback={<span>Checking API…</span>}>
          <ApiStatus />
        </Suspense>
      </p>
    </main>
  )
}
