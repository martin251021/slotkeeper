import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'

type Props = {
  id: string
  label: ReactNode
  hint?: ReactNode
  /** Replaces the hint, in red. */
  warning?: string
  children: ReactNode
}

/** A labelled form field with a hint below. The control describes itself with `${id}-hint`. */
export function Field({ id, label, hint, warning, children }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {(warning || hint) && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {warning ? <span className="text-destructive">{warning}</span> : hint}
        </p>
      )}
    </div>
  )
}
