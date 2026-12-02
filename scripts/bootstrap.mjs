#!/usr/bin/env node
/**
 * First-run setup: `pnpm bootstrap`, then `pnpm dev`.
 * Safe to run again — existing .env files are kept, migrations and seed are idempotent.
 * (Not named `setup`: `pnpm setup` is a built-in pnpm command and would win over the script.)
 */
import { execSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..');

const step = (title) => console.log(`\n▶ ${title}`);
const run = (command) => execSync(command, { cwd: root, stdio: 'inherit' });

const ENV_FILES = [
  ['apps/api/.env.example', 'apps/api/.env'],
  ['apps/web/.env.example', 'apps/web/.env.local'],
];

try {
  execSync('docker info', { stdio: 'ignore' });
} catch {
  console.error('✖ Docker is not running. Start Docker Desktop and run `pnpm bootstrap` again.');
  process.exit(1);
}

step('Installing dependencies');
run('pnpm install');

step('Preparing environment files');
for (const [example, target] of ENV_FILES) {
  if (existsSync(join(root, target))) {
    console.log(`  kept    ${target} (already exists)`);
  } else {
    copyFileSync(join(root, example), join(root, target));
    console.log(`  created ${target}`);
  }
}

step('Starting Postgres');
run('pnpm db:up');

step('Running migrations');
run('pnpm db:migrate');

step('Seeding demo data');
run('pnpm db:seed');

console.log(`
✔ Ready. Start the apps with:

    pnpm dev

  Web       http://localhost:3300
  API docs  http://localhost:4000/docs
`);
