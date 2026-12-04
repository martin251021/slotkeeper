# Deployment

Slotkeeper runs on three free plans, all in Frankfurt:

| Part     | Host   | Configuration                                                    |
| -------- | ------ | ---------------------------------------------------------------- |
| Web      | Vercel | Root directory `apps/web`; env `API_URL`; function region `fra1` |
| API      | Render | [`render.yaml`](../render.yaml) Blueprint; env `DATABASE_URL`    |
| Database | Neon   | Postgres 17, direct connection (no pooling)                      |

```
browser ──► Vercel (web) ──► Render (API) ──► Neon (Postgres)
```

The browser only talks to Vercel; the web server calls the API, so there is no CORS setup. Keep everything in one region: server code should sit next to the data.

## How deploys work

- A merge into `main` deploys both apps. Render waits for CI to pass (`autoDeployTrigger: checksPass`); Vercel deploys on push.
- The API applies pending migrations when it starts.
- Render's `buildFilter` skips API deploys for web-only changes.
- Vercel builds a preview for every branch. Previews are behind Vercel login and use the **production** API and database: bookings made there are real, and API changes from the branch are not in the preview.
- Render's free plan stops the API after 15 minutes without traffic; the first request after that takes about a minute. Neon suspends the database too but resumes in about a second.

## First-time setup

Secrets (the Neon connection string) are entered in the hosts' dashboards only, never committed.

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
2. Enter the Neon connection string as `DATABASE_URL` and apply.
3. The first deploy starts immediately. When the service is live, `<service URL>/health` returns `"status":"ok"` and `/docs` shows Swagger.

### 3. Vercel

1. **Add New → Project**, import this repository (GitHub access to this repository only).
2. **Root Directory**: `apps/web`. Framework, build and install commands stay on their defaults (pnpm workspace is detected).
3. Environment variable `API_URL` = the Render service URL without a trailing slash, for **Production** and **Preview**.
4. Deploy, then **Settings → Functions → Function Region → Frankfurt (fra1)** and redeploy.
5. Check the production domain: the home page shows "API online" and `/u/demo` lists free times.

Use the production domain (`<project>.vercel.app`) for links; branch and deployment URLs are protected previews.
