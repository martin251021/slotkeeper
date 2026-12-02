/** DataSource for the TypeORM CLI and scripts that run outside of Nest. */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { buildDataSourceOptions } from './database.options.js';

try {
  process.loadEnvFile();
} catch {
  // No .env file — rely on the real environment (CI, hosting).
}

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set');
}

export default new DataSource(
  buildDataSourceOptions({ databaseUrl, ssl: process.env.DB_SSL === 'true' }),
);
