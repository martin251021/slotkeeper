/** API calls made for the signed-in owner (Clerk session token + internal key). */
import 'server-only'
import { auth } from '@clerk/nextjs/server'
import { api, apiError } from './api'
import type { components } from './api-schema'

export type OwnerProfile = components['schemas']['OwnerProfileDto']
export type OwnerProfileInput = components['schemas']['SaveOwnerProfileDto']

/**
 * The owner's session token for the API. Redirects to sign-in when nobody is signed in,
 * so every page and action that calls this is protected by it.
 */
async function ownerHeaders(): Promise<{ authorization: string }> {
  const { isAuthenticated, getToken, redirectToSignIn } = await auth()
  const token = isAuthenticated ? await getToken() : null
  if (!token) return redirectToSignIn()
  return { authorization: `Bearer ${token}` }
}

export type OwnerProfileResult =
  | { status: 'ok'; profile: OwnerProfile }
  | { status: 'not-onboarded' }
  // The API has owner sign-in off (no CLERK_JWT_KEY), e.g. while a deployment is set up.
  | { status: 'unavailable' }

/** The owner's profile; not-onboarded until onboarding is finished. */
export async function getOwnerProfile(): Promise<OwnerProfileResult> {
  const { data, error, response } = await api.GET('/me', { headers: await ownerHeaders() })
  if (data) return { status: 'ok', profile: data }
  if (response.status === 404) return { status: 'not-onboarded' }
  if (response.status === 503) return { status: 'unavailable' }
  throw apiError('Loading the owner profile', response.status, error)
}

export type SaveResult =
  | { ok: true; profile: OwnerProfile }
  | { ok: false; status: number; error: unknown }

/** Creates (onboarding) or updates the owner's profile. Network errors come back as status 0. */
export async function saveOwnerProfile(body: OwnerProfileInput): Promise<SaveResult> {
  const headers = await ownerHeaders()
  const result = await api.PUT('/me', { headers, body }).catch((error: unknown) => {
    console.error('Saving the owner profile failed', error) // API unreachable
    return null
  })
  if (!result) return { ok: false, status: 0, error: null }
  if (result.data) return { ok: true, profile: result.data }
  return { ok: false, status: result.response.status, error: result.error }
}
