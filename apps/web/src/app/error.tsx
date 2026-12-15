'use client'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

/** Errors from the server arrive without details; they are logged there. */
export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            The page could not be loaded. Please wait a moment and try again.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button type="button" onClick={() => retry()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
