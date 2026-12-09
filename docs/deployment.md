# Deployment

Slotkeeper runs on free plans; web, API and database are in Frankfurt:

| Part     | Host     | Configuration                                                                                      |
| -------- | -------- | -------------------------------------------------------------------------------------------------- |
| Web      | Vercel   | Root directory `apps/web`; env `API_URL`, `INTERNAL_API_KEY`, Clerk keys; function region `fra1`   |
| API      | Render   | [`render.yaml`](../render.yaml) Blueprint; env `DATABASE_URL`, `INTERNAL_API_KEY`, `CLERK_JWT_KEY` |
| Database | Neon     | Postgres 17, direct connection (no pooling)                                                        |
| Sign-in  | Clerk    | Production instance on the domain `slotkeeper.dev` (owners only)                                   |
| Email    | ImprovMX | Forwards `privacy@slotkeeper.dev` to a private inbox                                               |
| Email    | Resend   | Sends booking emails from `mail.slotkeeper.dev` (region eu-west-1); env `RESEND_API_KEY` on Render |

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
- Render's free plan stops the API after 15 minutes without traffic, and the next request then takes about a minute. An uptime pinger keeps it awake (see [Keeping the API awake](#keeping-the-api-awake)). Neon suspends the database when idle and resumes in about a second.
- `DEMO_RESET=true` (set in `render.yaml`) resets the demo calendar `/u/demo` when the API starts and every night at 03:00 Europe/Bratislava: visitors' bookings are removed and the sample bookings move to the coming days.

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
5. Check the production domain: `/u/demo` lists free times.

Use the production domain (`<project>.vercel.app`) for links; branch and deployment URLs are protected previews.

### 4. Clerk (owner sign-in)

Clerk's production instance needs a domain you own; `*.vercel.app` is not accepted. The app uses `slotkeeper.dev`, bought and connected in Vercel (`www` redirects to it). Without the Clerk variables the app still runs, with owner sign-in off.

1. In the Clerk dashboard, switch from **Development** to **Create production instance**, clone the development settings, and enter `slotkeeper.dev`. Cloning copies the sign-in options and the session token claim, but not the OAuth credentials.
2. **Domains**: add the records Clerk lists in Vercel (**Domains → slotkeeper.dev → DNS Records**): CNAMEs `clerk`, `accounts`, `clkmail`, `clk._domainkey`, `clk2._domainkey`, and TXT `_dmarc`. Vercel warns that a record overrides its `*` wildcard for that subdomain; that is expected. Wait until Clerk shows them as verified and has issued the SSL certificates.
3. Production needs your own OAuth apps, each with the callback URL that Clerk shows under **SSO connections → Use custom credentials**:
   - GitHub → Settings → Developer settings → **OAuth Apps** (not GitHub Apps). Homepage `https://slotkeeper.dev`.
   - Google Cloud Console → a project → **Google Auth Platform**. Audience **External**. Branding: home page and authorized domain `slotkeeper.dev`, privacy policy `https://slotkeeper.dev/privacy`, and no logo (a logo triggers Google's brand verification). Keep the default scopes. **Publish** the app (status _In production_), otherwise only listed test users can sign in. Then create a **Web application** client with the origin `https://slotkeeper.dev`.
4. **Sessions → Customize session token** must contain `{ "email": "{{user.primary_email_address}}" }`. The API rejects tokens without it. Cloning copies it; check that it is there.
5. Render → **Environment**: `CLERK_JWT_KEY` = the **production** instance's **API keys → Show JWT public key → PEM Public Key**, the whole block including the `BEGIN`/`END` lines, without quotes. The development key looks similar but every production token would fail its signature check. `CLERK_AUTHORIZED_PARTIES` comes from `render.yaml`.
6. Vercel → **Settings → Environment Variables**, **Production only**: `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (`pk_live_…`, type Config) and `CLERK_SECRET_KEY` (`sk_live_…`, type Secret). Redeploy. Sign-in turns on only when both keys are set.
7. Check: sign in on `https://slotkeeper.dev`, finish onboarding, and open your public page. If it fails, Render's log has a line `Owner session token rejected: <reason>`.

Previews have no Clerk keys, so sign-in is off there. Production Clerk keys only work on `slotkeeper.dev` anyway.

### 5. Email forwarding

`privacy@slotkeeper.dev` (the contact on `/privacy`) is forwarded by ImprovMX (free plan) to a private inbox. Records in Vercel DNS on the apex domain: MX `mx1.improvmx.com` (priority 10) and `mx2.improvmx.com` (20), TXT `v=spf1 include:spf.improvmx.com -all`. They do not affect Clerk, which sends from `clkmail.slotkeeper.dev` with its own DKIM keys. Replies go out from the private inbox; sending as `@slotkeeper.dev` would need ImprovMX's paid SMTP.

### 6. Booking emails (Resend)

The API sends booking emails through Resend (free plan) from `noreply@mail.slotkeeper.dev`; replies go to the other side of the booking (`Reply-To`). Without `RESEND_API_KEY` the API runs and only logs that emails were not sent.

1. Resend → **Domains → Add Domain** `mail.slotkeeper.dev`, region **Ireland (eu-west-1)**. A subdomain keeps its sending reputation and records apart from the apex, where ImprovMX's MX and SPF records live.
2. **Auto configure** with Vercel adds the records to Vercel DNS: TXT `resend._domainkey.mail` (DKIM) and CNAMEs `send.mail` and `rsend.mail` (SPF and bounces). None of them is on the apex. Leave **Enable receiving** off. Wait until the domain shows as **Verified**.
3. **API Keys**: create a key with **Sending access** for `mail.slotkeeper.dev` only, one for production and a separate one for local development.
4. Render → **Environment**: `RESEND_API_KEY` = the production key. `MAIL_FROM` and `WEB_URL` come from `render.yaml`.
5. Check: book a time on your own page (not `/u/demo`, which sends nothing) with your own address. Resend's **Emails** log shows every send; failures are also in Render's log as `Email <id> failed`.

## Keeping the API awake

A first visit that waits a minute for a sleeping API looks like a broken app, so an external pinger calls the API every 5 minutes. [UptimeRobot](https://uptimerobot.com) (free plan) runs it as a monitor:

- Type **HTTP(s)**, URL `<Render service URL>/health/live`, interval 5 minutes.
- Its email alerts double as an uptime alert. UptimeRobot may send `HEAD` instead of `GET`; Express answers `HEAD` for any `GET` route.

`/health/live` answers without touching the database, so Neon still suspends between real requests. Render's own health check uses it for the same reason (`healthCheckPath` in `render.yaml`); `/health` with the database check stays for manual checks.

Running all month uses about 744 of the free plan's monthly instance hours (750 per workspace at the time of writing), so the workspace has room for this one always-on free service only.

## Changing the internal key

Set the new value on Render and on Vercel, then redeploy both (Vercel uses new variables only in a new deployment). Until both run with the new key, the API rejects the web app's requests.
