import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { AvailabilityWindow } from '@/lib/api/types'
import { SUGGESTED_SCHEDULE } from '@/lib/schedule'
import { AvailabilityEditor } from '../availability/_components/availability-editor'

type Props = {
  timezone: string
  rules: AvailabilityWindow[]
  /** The read-only demo: the hours can be edited, but not saved. */
  demo?: boolean
  /** Onboarding step 2: saving finishes onboarding and opens the last step. */
  onboarding?: boolean
}

/** The weekly hours editor, shared by /dashboard/availability, /demo/availability and onboarding. */
export function AvailabilityCard({ timezone, rules, demo = false, onboarding = false }: Props) {
  // An owner without hours starts from a suggestion.
  const suggested = rules.length === 0
  return (
    <Card>
      <CardHeader>
        <CardTitle>{onboarding ? 'When can guests book you?' : 'Available hours'}</CardTitle>
        <CardDescription>
          Every week, guests can book {demo ? 'slots' : 'you'} within these hours. Times are in{' '}
          {timezone.replaceAll('_', ' ')}.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AvailabilityEditor
          initial={suggested ? SUGGESTED_SCHEDULE : rules}
          suggested={suggested}
          demo={demo}
          onboarding={onboarding}
        />
      </CardContent>
    </Card>
  )
}
