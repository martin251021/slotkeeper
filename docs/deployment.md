# Deployment

Slotkeeper runs on three free plans, all in Frankfurt:

| Part     | Host   | Configuration                                                                                      |
| -------- | ------ | -------------------------------------------------------------------------------------------------- |
| Web      | Vercel | Root directory `apps/web`; env `API_URL`, `INTERNAL_API_KEY`, Clerk keys; function region `fra1`   |
| API      | Render | [`render.yaml`](../render.yaml) Blueprint; env `DATABASE_URL`, `INTERNAL_API_KEY`, `CLERK_JWT_KEY` |
| Database | Neon   | Postgres 17, direct connection (no pooling)                                                        |
| Sign-in  | Clerk  | Production instance on the domain `slotkeeper.dev` (owners only)                                   |

```
browser ──► Vercel (web) ──► Render (API) ──► Neon (Postgres)
```

The browser only talks to Vercel; the web server calls the API, so there is no CORS setup. Keep everything in one region: server code should sit next to the data.

The API accepts only requests with the shared `INTERNAL_API_KEY` (except `/health` and `/docs`). The web server sends the key and the guest's IP, so the API rate-limits each guest separately: 60 requests and 5 bookings per minute.

## How deploys work

- A merge into `main` deploys both apps. Render waits for CI to pass (`autoDeployTrigger: checksPass`); Vercel deploys on push.
- The API applies pending migrations when it starts.
- Render's `buildFilter` skips API deploys for web-only changes.
- Vercel builds a preview for every branch. Previews are behind Vercel login and use the **production** API and database: bookings made there are real, and API changes from the branch are not in the preview.
- Render's free plan stops the API after 15 minutes without traffic; the first request after that takes about a minute. Neon suspends the database too but resumes in about a second.
- `DEMO_RESET_ON_START=true` (set in `render.yaml`) resets the demo calendar `/u/demo` on every start, so each wake-up gives a clean demo with sample bookings on the coming days. Bookings made on the demo last until the API next sleeps.

## First-time setup

Secrets (the Neon connection string and the internal API key) are entered in the hosts' dashboards only, never committed. Generate the internal key once and use the same value on Render and Vercel:

```bash
openssl rand -hex 32
```

### 1. Neon

1. New project: Postgres **17**, AWS **Europe Central 1 (Frankfurt)**. Use the default `production` branch, `neondb` database and `neondb_owner` role.
2. **Connect** → turn **Connection pooling off** (the host must not contain `-pooler`) → copy the connection string.
3. Check it and create the schema from your machine:

   ```bash
   DATABASE_URL='<neon connection string>' DB_SSL=true pnpm db:migrate
   ```

4. Fill the demo calendar `/u/demo`:

   ```bash
   DATABASE_URL='<neon connection string>' DB_SSL=true pnpm db:seed
   ```

Neon's onboarding offers an "agent setup" (CLI, MCP server, skills). It is not needed: the app only uses the connection string.

### 2. Render

1. **New → Blueprint**, connect GitHub with access to this repository only, branch `main`, Blueprint path `render.yaml`.
2. Enter the Neon connection string as `DATABASE_URL`, the internal key as `INTERNAL_API_KEY`, and apply.
3. The first deploy starts immediately. When the service is live, `<service URL>/health` returns `"status":"ok"` and `/docs` shows Swagger.

### 3. Vercel

1. **Add New → Project**, import this repository (GitHub access to this repository only).
2. **Root Directory**: `apps/web`. Framework, build and install commands stay on their defaults (pnpm workspace is detected).
3. Environment variables for **Production** and **Preview**: `API_URL` = the Render service URL without a trailing slash, `INTERNAL_API_KEY` = the same key as on Render (mark it Sensitive).
4. Deploy, then **Settings → Functions → Function Region → Frankfurt (fra1)** and redeploy.
5. Check the production domain: the home page shows "API online" and `/u/demo` lists free times.

Use the production domain (`<project>.vercel.app`) for links; branch and deployment URLs are protected previews.

### 4. Clerk (owner sign-in)

Clerk's production instance needs a domain you own; `*.vercel.app` is not accepted. The app uses `slotkeeper.dev`, bought and connected in Vercel (`www` redirects to it). Without the Clerk variables the app still runs, with owner sign-in off.

1. In the Clerk dashboard, create the **production** instance of the application for `slotkeeper.dev` and add the DNS records it lists in Vercel (**Domains → slotkeeper.dev → DNS records**). Wait until Clerk shows them as verified.
2. Sign-in options: Email (verification code, no password), Google and GitHub. Production needs your own OAuth apps:
   - Google Cloud Console: an OAuth client (web application) with the redirect URI that Clerk shows.
   - GitHub → Settings → Developer settings → OAuth Apps, with the callback URL that Clerk shows.
3. **Sessions → Customize session token**: add the claim `{ "email": "{{user.primary_email_address}}" }`. The API rejects tokens without it; the claim is set per instance, so add it in production too.
4. Render → **Environment**: `CLERK_JWT_KEY` = **API keys → Show JWT public key → PEM Public Key**, the whole block including the `BEGIN`/`END` lines. `CLERK_AUTHORIZED_PARTIES` comes from `render.yaml`.
5. Vercel → **Settings → Environment Variables** (Production): `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_…`) and `CLERK_SECRET_KEY` (`sk_live_…`, Sensitive). Redeploy.
6. Check: sign in on `https://slotkeeper.dev`, finish onboarding, and open your public page.

Previews have no Clerk keys, so sign-in is off there.

## Changing the internal key

Set the new value on Render and on Vercel, then redeploy both (Vercel uses new variables only in a new deployment). Until both run with the new key, the API rejects the web app's requests.
