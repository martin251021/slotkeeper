# Slotkeeper

[![CI](https://github.com/martin251021/slotkeeper/actions/workflows/ci.yml/badge.svg)](https://github.com/martin251021/slotkeeper/actions/workflows/ci.yml)

A scheduling app: an owner sets weekly availability, guests book a time slot on the owner's public page.

> Work in progress. Currently in place: the public booking page `/u/:slug` with its API, database schema, migrations and demo data. See [Roadmap](#roadmap).

## Stack

|            |                                                                      |
| ---------- | -------------------------------------------------------------------- |
| `apps/web` | Next.js 16 (App Router, Cache Components), Tailwind CSS              |
| `apps/api` | NestJS 12 (ESM), TypeORM 1, class-validator, Swagger, pino, Terminus |
| Database   | PostgreSQL 17 (`btree_gist`, exclusion constraints, `timestamptz`)   |
| Tooling    | pnpm workspaces, Biome, Vitest, Testcontainers, Docker Compose       |

## Notes

- Overlapping bookings are prevented by a Postgres exclusion constraint (`bookings_no_overlap`) rather than by a check in application code. Tests: [`booking-constraints.e2e-spec.ts`](apps/api/test/booking-constraints.e2e-spec.ts).
- Availability rules are stored in the owner's local time (`time` + IANA time zone), bookings as `timestamptz`.
- Schema changes go through migrations only; the API applies pending ones on startup.
- The web app calls the API from the server only, with types generated from the API's OpenAPI document (`pnpm api:types`).

## Getting started

Requirements: Node 24, pnpm, Docker (running).

```bash
pnpm bootstrap   # first run only: install, .env files, Postgres, migrations, demo data
pnpm dev         # Postgres (if not running) + API + web, with hot reload
```

- Web: http://localhost:3300
- API docs (Swagger): http://localhost:4000/docs
- Health check: http://localhost:4000/health

`pnpm bootstrap` is safe to re-run: it keeps existing `.env` files and resets the demo data.

`pnpm dev` starts things in order: Postgres (waits for its health check), then the API, and the web app only once the API's `/health` responds — so the first page load never sees the API as down. Output from both apps is prefixed `[api]` / `[web]`; Ctrl+C stops both. Postgres keeps running afterwards, so the next start is fast.

### Other commands

| Command                                                               | What it does                                                        |
| --------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `pnpm dev:api` / `pnpm dev:web`                                       | Run just one app                                                    |
| `pnpm db:up` / `pnpm db:down`                                         | Start / stop Postgres (data kept in a Docker volume)                |
| `pnpm db:migrate`                                                     | Apply pending migrations (the API also does this on startup)        |
| `pnpm db:seed`                                                        | Reset the demo calendar at `/u/demo`                                |
| `pnpm --filter api migration:generate src/database/migrations/<Name>` | Generate a migration from entity changes (Postgres must be running) |
| `pnpm --filter api migration:check`                                   | Verify entities and database schema match                           |
| `pnpm --filter api migration:revert` / `migration:show`               | Undo the last migration / list applied and pending ones             |
| `pnpm build` / `pnpm lint` / `pnpm typecheck` / `pnpm test`           | Across all apps                                                     |
| `pnpm format`                                                         | Format and apply safe lint fixes (Biome)                            |
| `pnpm api:types`                                                      | Regenerate `apps/api/openapi.json` and the web app's API types      |

### Ports and local database

|          |                                                           |
| -------- | --------------------------------------------------------- |
| Web      | `3300`                                                    |
| API      | `4000` (Swagger at `/docs`, OpenAPI JSON at `/docs-json`) |
| Postgres | `5433` — user, password and database are all `slotkeeper` |

## Tests

```bash
pnpm --filter api test       # unit tests
pnpm --filter api test:e2e   # database tests (needs Docker running)
```

## Deployment

Every merge into `main` deploys automatically once CI has passed.

| Part     | Host   | Configuration                                                     |
| -------- | ------ | ----------------------------------------------------------------- |
| Web      | Vercel | Root directory `apps/web`; env `API_URL` = the API's public URL   |
| API      | Render | [`render.yaml`](render.yaml) Blueprint; env `DATABASE_URL`        |
| Database | Neon   | Postgres 17, region Frankfurt; connection string → `DATABASE_URL` |

The browser only talks to Vercel; the web server calls the API, so there is no CORS setup. The API applies pending migrations when it starts. Render's free plan stops the API after 15 minutes without traffic, so the first request after a pause takes about a minute.

First-time setup:

1. **Neon**: create a project (Postgres 17, region Frankfurt) and copy the connection string.
2. **Render**: New → Blueprint → this repository. Render reads `render.yaml`; enter the Neon string as `DATABASE_URL`. Check that `/health` on the service URL returns `"status":"ok"`.
3. **Vercel**: import the repository, set the root directory to `apps/web` and `API_URL` to the Render service URL (no trailing slash).
4. **Demo data**: fill the production database once:

   ```bash
   DATABASE_URL='<neon connection string>' DB_SSL=true pnpm db:seed
   ```

Pull request previews on Vercel use the production API and database.

## Roadmap

- [x] Monorepo, schema with exclusion constraint, migrations, demo seed, health check
- [x] Public booking page `/u/:slug`: slot calculation (time zones, DST) and booking endpoint
- [ ] Owner area: sign-in (Clerk, JWT verified in NestJS via JWKS), availability editor, bookings list
- [ ] Cancel links, rate limiting, daily demo reset, CI, deployment
