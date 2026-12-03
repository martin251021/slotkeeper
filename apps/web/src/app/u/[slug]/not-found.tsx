import { cn } from '@/lib/utils'

export default function CalendarNotFound() {
  return (
    <main
      className={cn(
        'mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center',
        'gap-2 px-4 py-24 sm:px-6',
      )}
    >
      <h1 className="font-heading text-2xl font-semibold tracking-tight">Calendar not found</h1>
      <p className="text-muted-foreground">Check the link you were given.</p>
    </main>
  )
}
