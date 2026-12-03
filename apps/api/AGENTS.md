# AGENTS.md — apps/api

Project-wide rules are in the root `AGENTS.md`. This file covers the NestJS app only.

## NestJS 12 (likely newer than what you know)

- Documentation index: https://docs.nestjs.com/llms.txt (a markdown page per chapter). Check it instead of relying on memory.
- Nest's packages are ESM only, and so is this app: relative imports end in `.js`, there is no `__dirname` (use `import.meta.dirname`), and tests run on Vitest (`vi.fn()`, not `jest.fn()`).
- Validation uses `class-validator` DTOs through the global `ValidationPipe` (`whitelist`, `forbidNonWhitelisted`, `transform`).
- Before adding a library or writing infrastructure yourself, check whether a first-party `@nestjs/*` package covers it.

## Layout

- `src/main.ts` — bootstrap: pino logger, Swagger at `/docs` (JSON at `/docs-json`), listens on `PORT`.
- `src/app.module.ts` — root module: config (validated by `src/config/env.validation.ts`), logger, TypeORM, feature modules, global `ValidationPipe` and `DatabaseExceptionFilter` (registered here, not in `main.ts`, so e2e tests that import `AppModule` get them too).
- `src/<feature>/` — entities, services and controllers per feature (`users`, `availability`, `bookings`, `public-booking`, `health`).
- `src/database/` — `database.options.ts` (shared DataSource options, entity and migration lists), `data-source.ts` (for the TypeORM CLI), `migrations/`, `seed.ts`.
- `src/demo/demo-data.ts` — idempotent reset of the demo calendar (used by the seed).

## Testing

Commands are in the root `README.md` and `package.json`. Unit tests sit next to the code as `src/**/*.spec.ts`; database tests are in `test/*.e2e-spec.ts`. The migration and seed scripts build first and run from `dist/` (`dist/database/data-source.js`).

When a task says how to test, follow it. When it says nothing, cover the behaviour you change with focused tests rather than broad e2e suites.
