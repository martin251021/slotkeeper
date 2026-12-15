import 'server-only'
import { headers } from 'next/headers'
import createClient from 'openapi-fetch'
import type { paths } from './schema'

const API_URL = process.env.API_URL ?? 'http://localhost:4000'

export const api = createClient<paths>({
  baseUrl: API_URL,
  headers: { 'x-internal-key': process.env.INTERNAL_API_KEY },
})

/** Vercel (and `next dev`) set x-forwarded-for to the client's IP. */
export const guestHeaders = async (): Promise<Record<string, string>> => {
  const incoming = await headers()
  const ip = incoming.get('x-forwarded-for')?.split(',')[0]?.trim() || incoming.get('x-real-ip')
  return ip ? { 'x-client-ip': ip } : {}
}
