# AGENTS.md — Slotkeeper

Scheduling app: an owner sets weekly availability, guests book a slot on the owner's public page (`/u/:slug`).
pnpm monorepo: `apps/web` (Next.js 16) and `apps/api` (NestJS 12 + TypeORM 1), PostgreSQL 17 in Docker.
Each app has its own `AGENTS.md` with framework-specific notes — read it before changing that app.

**Setup, commands and ports are in `README.md`** — read it first. This file only holds the rules that are not written anywhere else. Keep it that way: facts about running the project go to the README, not here.

## Architecture rules

- **API types are generated, not written.** After changing an endpoint or DTO, run `pnpm api:types` and commit the updated `apps/api/openapi.json` and `apps/web/src/lib/api/schema.d.ts`; CI fails when they are out of date.
- **The browser never calls the API.** The web app calls it only from the server (Server Components, Server Actions) through the client in `apps/web/src/lib/api/client.ts`. The API URL is the server-only `API_URL`; never add `NEXT_PUBLIC_API_URL` or a client-side fetch to the API. API calls live only in `apps/web/src/lib/api/`, Next.js's "Data Access Layer", one file per audience (`owner.ts`, `public-booking.ts`, `demo.ts`): pages and Server Actions call those functions, never `api` directly. Everything in `lib/api/` is `server-only` except the generated `schema.d.ts` and `types.ts`, the one place that names the API's DTOs, which Client Components may import. Pure helpers stay outside `lib/api/`; date and time helpers are in `lib/time/`. Reads return data (or a small status union for expected statuses such as 404 and 429) and throw `apiError` for anything else; writes return a `SaveResult`, which actions turn into a message with `failureMessage`.
- **The API trusts only the web server.** Every request needs the shared `INTERNAL_API_KEY` in `x-internal-key` (routes marked `@Public()` excepted); calls made for a guest also send `x-client-ip`, which the rate limits count by. Never send the key or call the API from client code.
- **Auth:** Clerk handles owner sign-in in Next.js. The web server sends the owner's Clerk session token as `Authorization: Bearer`, next to the internal key. `OwnerAuthGuard` (owner routes only) verifies it offline with Clerk's PEM public key (`CLERK_JWT_KEY`) and checks `azp` against `CLERK_AUTHORIZED_PARTIES`. The email comes from a custom `email` claim, configured in each Clerk instance's dashboard. Owners are stored in `users` by `auth_provider_id` (Clerk user ID) through `PUT /me`. Guests never sign in.
- **Clerk is optional:** without the Clerk variables the app runs with owner sign-in off (the API answers 503 on owner routes), so the public pages work without a Clerk account. Keep it that way.
- **Controller decorators:** owner controllers use `@OwnerRoute()` (guard plus shared Swagger metadata), controllers called for guests use `@GuestRoute(tag)`; `@Public()` is only for routes without the internal key (e.g. `/health`). Per-endpoint responses stay on the endpoint.
- **Demo privacy:** visitors book on the demo page `/u/demo` with real names and emails. The public demo of the owner area (`/demo`, API `/demo/*`) returns full details only for the seeded sample bookings (`bookings.is_sample`, set only by the demo seed). Visitors' bookings are anonymized in the API (`DemoBookingDto.from`): time and status only, guest name and email `null`.
- **Time:** availability rules are wall-clock time in the owner's IANA time zone (`time` + `users.timezone`); bookings are `timestamptz`. The API speaks UTC ISO strings; the web app shows times in the guest's browser time zone. Use Luxon for time-zone math.
- **Double booking** is prevented by the `bookings_no_overlap` exclusion constraint. Do not add check-then-insert logic for it; let the insert fail. `DatabaseExceptionFilter` maps SQLSTATE `23P01` to `409 Conflict`. Still validate in the API that a requested slot lies within availability — the constraint only prevents overlaps.

## Database and migrations

- Schema changes go through migrations only. `synchronize` and `installExtensions` stay off.
- Workflow for a schema change:
  1. Change the entity.
  2. `pnpm --filter api migration:generate src/database/migrations/<Name>` (Postgres must be running and migrated).
  3. Review the generated SQL and fix it if needed.
  4. Register the migration class in the `migrations` array in `apps/api/src/database/database.options.ts` (listed explicitly, not globbed).
  5. The API applies pending migrations on startup (or `pnpm db:migrate`).
- Write by hand only what the generator cannot express: extensions, exclusion constraints, data migrations.
- Entities must match the migrations exactly, so that `pnpm --filter api migration:check` reports no changes: name constraints and foreign keys explicitly (`foreignKeyConstraintName`), and use `@Generated('uuid')` for `gen_random_uuid()` defaults.

## Testing

- Pure logic (e.g. slot calculation): unit tests without a database, next to the code as `*.spec.ts`.
- Behaviour that depends on the database (constraints, concurrency, queries, migrations, API flows): `apps/api/test/*.e2e-spec.ts` against a real Postgres via Testcontainers. Never mocks or SQLite for these.

## Conventions

- English for code, comments, UI text and commit messages.
- Comments explain why, not what: a non-obvious reason, constraint or trap (time-zone math, concurrency, privacy, a library quirk), in as few lines as it takes. Do not restate a name, type or signature, describe Tailwind classes, refer to details in other files, or repeat a rule from an `AGENTS.md`.
- Formatting and linting: Biome, configured once in the root `biome.json`. `apps/web` additionally runs ESLint with `eslint-config-next` only for Next.js and React rules. Do not add Prettier or other linters.
- Functions: React components, hooks and Next.js entry points (pages, layouts, `generateMetadata`, route handlers, Server Actions) are `function` declarations, as Next.js and shadcn write them. Every other function, top-level helpers in both apps and tests included, is an arrow `const`.
- File layout: top-level types (`type`, `interface`) and constants with fixed values (literals, arrays, objects, regexes, class-name strings, also when built with `cn()`) go at the top of the file, right after the imports, before any function, component or class, also in tests. Values computed by code at runtime (e.g. a decorator from `createParamDecorator`) stay where they are used.
- Tailwind classes in `apps/web`: when a `className` does not fit on one line, split it with `cn()` into several strings grouped by concern (layout, spacing, colours, states), one string per line. A combination that repeats belongs in a component or a `cva` variant, not in `@apply`. Use a class from the scale when the value is on it (in Tailwind 4 every multiple of 0.25rem is: `h-88`, not `h-[22rem]`); arbitrary values only for what the scale cannot express.
- Dark mode follows the device setting only (`prefers-color-scheme`, pure CSS in `globals.css`); there is no manual toggle, so no theme script, cookie or `localStorage`. Use the theme tokens (`bg-background`, `text-muted-foreground`, …), not raw palette colours, so both schemes work; `dark:` is the media-query variant. Clerk's components take their colours from the same CSS variables (`appearance` in the root layout).
- New environment variables: add them to the app's `.env.example`, and in the API also to `src/config/env.validation.ts`. Never commit `.env` files.
- Before finishing a change: `pnpm lint`, `pnpm typecheck`, `pnpm test` (and `test:e2e` when database behaviour changed). CI (`.github/workflows/ci.yml`) runs the same checks on every pull request.
- When a project-wide decision is made, record it in this file.

## Git workflow

- Every change goes through its own branch and a pull request into `main`; do not commit to `main` directly.
- Types: `feat` (new behaviour), `fix` (bug fix), `ref` (refactoring without behaviour change), `ci` (CI workflows), `docs` (documentation only), `chore` (dependencies, configuration, tooling).
- Branch names: `<type>/<short-kebab-description>`, e.g. `feat/public-booking-page`, `fix/slot-dst-gap`.
- Commit messages and pull request titles: `<type>: <imperative summary>`, e.g. `feat: add slot calculation`. Keep the first line under about 72 characters.
