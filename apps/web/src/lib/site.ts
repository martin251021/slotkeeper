import 'server-only'
import { headers } from 'next/headers'

/** The origin this request came in on, e.g. https://slotkeeper.dev or http://localhost:3300. */
export const siteOrigin = async (): Promise<string> => {
  const incoming = await headers()
  const host = incoming.get('x-forwarded-host') ?? incoming.get('host') ?? 'localhost:3300'
  const protocol =
    incoming.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')
  return `${protocol}://${host}`
}
