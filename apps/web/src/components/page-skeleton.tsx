import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

const LINE_WIDTHS = ['w-full', 'w-5/6', 'w-2/3']

/**
 * Mirrors only the layout, not any card's content, so one component serves every page. It fades
 * in after a short delay, so a fast load does not flash it.
 */
export function PageSkeleton({
  cards = 1,
  heading = false,
}: {
  cards?: number
  heading?: boolean
}) {
  return (
    <div
      role="status"
      aria-busy="true"
      className={cn(
        'flex flex-col gap-6',
        'animate-in fade-in fill-mode-backwards delay-150 duration-300',
      )}
    >
      <span className="sr-only">Loading…</span>
      {heading && <Skeleton className="h-8 w-48" />}
      {Array.from({ length: cards }, (_, card) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: static placeholder list
        <Card key={card} aria-hidden="true">
          <CardHeader>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-1/2" />
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {LINE_WIDTHS.map((width) => (
              <Skeleton key={width} className={cn('h-4', width)} />
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
