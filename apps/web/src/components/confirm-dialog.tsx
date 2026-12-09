'use client'

import { type ReactElement, useState, useTransition } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

export type ConfirmResult = { status: 'idle' } | { status: 'error'; message: string }

type Props = {
  /** The button that opens the dialog, e.g. `<Button variant="ghost">Cancel</Button>`. */
  trigger: ReactElement
  title: string
  description: string
  confirmLabel: string
  pendingLabel: string
  cancelLabel: string
  /** Usually a server action. An error result keeps the dialog open and shows its message. */
  onConfirm: () => Promise<ConfirmResult>
}

/**
 * Asks before a destructive action. The dialog stays open while the action runs, closes once
 * it succeeds and shows the error otherwise; it cannot be dismissed while the action runs.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmLabel,
  pendingLabel,
  cancelLabel,
  onConfirm,
}: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()

  const handleOpenChange = (next: boolean) => {
    if (pending) return
    if (next) setError(null)
    setOpen(next)
  }

  const confirm = () => {
    startTransition(async () => {
      const result = await onConfirm()
      if (result.status === 'error') setError(result.message)
      else setOpen(false)
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && !pending && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={confirm}>
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
