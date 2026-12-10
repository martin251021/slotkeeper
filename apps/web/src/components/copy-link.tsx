'use client'

import { Check, Copy } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

/** How long the button says "Copied". */
const COPIED_MS = 2000

/**
 * A link in a read-only field with a Copy button. When the clipboard is not available
 * (an old browser, or a page not on HTTPS), the link is selected for copying by hand.
 */
export function CopyLink({ url, label }: { url: string; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_MS)
    return () => clearTimeout(timer)
  }, [copied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      input.current?.select()
    }
  }

  return (
    <div className="flex gap-2">
      <Input
        ref={input}
        readOnly
        value={url}
        aria-label={label}
        onFocus={(event) => event.target.select()}
        className="font-mono"
      />
      <Button type="button" variant="outline" onClick={copy}>
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
      </Button>
    </div>
  )
}
