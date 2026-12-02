/**
 * The web app talks to the API only from the server (Server Components and
 * Server Actions). The browser never calls the API directly, so there are no
 * cross-site cookies to deal with and no CORS in production.
 */
const API_URL = process.env.API_URL ?? 'http://localhost:4000';

export async function apiFetch(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${API_URL}${path}`, init);
}

export type ApiHealth = { ok: boolean };

export async function getApiHealth(): Promise<ApiHealth> {
  try {
    const res = await apiFetch('/health', { signal: AbortSignal.timeout(3000) });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}
