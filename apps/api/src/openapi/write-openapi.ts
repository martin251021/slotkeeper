/**
 * Writes the OpenAPI document to apps/api/openapi.json without starting the
 * server or connecting to the database (Nest's preview mode only reads metadata).
 */
import 'reflect-metadata'
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { NestFactory } from '@nestjs/core'

// AppModule validates the environment when it is imported; no database or key is used here.
process.env.DATABASE_URL ??= 'postgres://unused'
process.env.INTERNAL_API_KEY ??= 'openapi-generation-only-not-a-real-key'
const { AppModule } = await import('../app.module.js')
const { createOpenApiDocument } = await import('./openapi.js')

const app = await NestFactory.create(AppModule, { preview: true, logger: false })
const target = resolve(import.meta.dirname, '../../openapi.json')
await writeFile(target, `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`)
await app.close()
console.log(`OpenAPI document written to ${target}`)
