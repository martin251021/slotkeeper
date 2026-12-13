# Slotkeeper

[![CI](https://github.com/martin251021/slotkeeper/actions/workflows/ci.yml/badge.svg)](https://github.com/martin251021/slotkeeper/actions/workflows/ci.yml)

A scheduling app: an owner sets weekly availability, guests book a time slot on the owner's public page.

**Live demo:** [slotkeeper.dev/u/demo](https://slotkeeper.dev/u/demo) to book a slot, [slotkeeper.dev/demo](https://slotkeeper.dev/demo) for a read-only owner dashboard without signing in. The demo resets every night, so bookings made there do not stay long.

> Work in progress. Currently in place: the public booking page `/u/:slug` with its API, database schema, migrations and demo data, owner sign-in with onboarding, the weekly availability editor, the owner's bookings list, cancelling by the owner or by the guest through their link, booking emails, per-owner booking rules (how far ahead and how soon guests can book), and a read-only demo of the owner dashboard. See [Roadmap](#roadmap).

## Stack

|            |                                                                      |
| ---------- | -------------------------------------------------------------------- |
| `apps/web` | Next.js 16 (App Router, Cache Components), Tailwind CSS              |
| `apps/api` | NestJS 12 (ESM), TypeORM 1, class-validator, Swagger, pino, Terminus |
| Database   | PostgreSQL 17 (`btree_gist`, exclusion constraints, `timestamptz`)   |
| Sign-in    | Clerk (owners only; the API verifies session tokens itself)          |
| Email      | Resend (booking confirmations and cancellations)                     |
| Tooling    | pnpm workspaces, Biome, Vitest, Testcontainers, Docker Compose       |

## Notes

- Overlapping bookings are prevented by a Postgres exclusion constraint (`bookings_no_overlap`) rather than by a check in application code. Tests: [`booking-constraints.e2e-spec.ts`](apps/api/test/booking-constraints.e2e-spec.ts).
- Availability rules are stored in the owner's local time (`time` + IANA time zone), bookings as `timestamptz`.
- Schema changes go through migrations only; the API applies pending ones on startup.
- The web app calls the API from the server only, with types generated from the API's OpenAPI document (`pnpm api:types`).
- The API accepts only calls from the web server (shared key) and rate-limits each guest by the IP the web server reports.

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

In VS Code, install the recommended Biome extension: the workspace settings in `.vscode/` format with Biome and organize imports on save, instead of a globally set formatter such as Prettier.

### Owner sign-in (optional)

Owners sign in with [Clerk](https://clerk.com). Without Clerk keys everything else runs, and the sign-in link is hidden. To try the owner side locally:

1. Create an application in the Clerk dashboard (free) with Email (verification code), Google and GitHub.
2. **Sessions → Customize session token**: add the claim `{ "email": "{{user.primary_email_address}}" }`.
3. **API keys**: put the publishable and secret key into `apps/web/.env.local`, and the **PEM public key** into `apps/api/.env` as `CLERK_JWT_KEY` (in double quotes, line breaks kept). The `.env.example` files list the variables.
4. Restart `pnpm dev` and open http://localhost:3300/dashboard.

### Booking emails (optional)

The API emails the guest a confirmation with the cancel link and tells the owner about new and cancelled bookings, through [Resend](https://resend.com). Each email carries a calendar invite (`invite.ics`), and a cancellation removes the event from both sides' calendars: the side that cancelled gets a short receipt with the cancel. Without `RESEND_API_KEY` it only logs that an email was not sent. Nothing is sent for the demo calendar `/u/demo`, where anyone can enter any address. To send for real locally, put an API key with sending access into `apps/api/.env` as `RESEND_API_KEY`, next to `MAIL_FROM` (on a domain verified in Resend) and `WEB_URL`. The e2e tests never use the key from `.env`.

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
pnpm test                    # unit tests of both apps
pnpm --filter web test:watch # web unit tests in watch mode
pnpm --filter api test:e2e   # database tests (needs Docker running)
```

## Deployment

Web on Vercel, API on Render, Postgres on Neon, all in Frankfurt. Every merge into `main` deploys automatically once CI has passed; the API applies pending migrations on startup. Setup and details: [docs/deployment.md](docs/deployment.md).

## Roadmap

- [x] Monorepo, schema with exclusion constraint, migrations, demo seed, health check
- [x] Public booking page `/u/:slug`: slot calculation (time zones, DST) and booking endpoint
- [x] Owner sign-in (Clerk, session token verified in NestJS) and onboarding
- [x] Owner availability editor
- [x] Owner bookings list, grouped by day
- [x] CI and deployment (Vercel, Render, Neon)
- [x] Rate limiting and demo reset
- [x] Cancelling bookings: by the owner, and by the guest through a secret link
- [x] Read-only demo of the owner dashboard at `/demo`: sample bookings, plus visitors' bookings anonymized
- [x] Booking emails (Resend): confirmation with the cancel link to the guest, new and cancelled bookings to the other side, times in the guest's own time zone
- [x] Calendar invites (.ics) in booking emails
- [x] Booking rules: per-owner booking horizon and minimum notice, set in the settings
