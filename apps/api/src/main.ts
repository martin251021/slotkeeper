import 'reflect-metadata'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { SwaggerModule } from '@nestjs/swagger'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module.js'
import type { EnvironmentVariables } from './config/env.validation.js'
import { createOpenApiDocument } from './openapi/openapi.js'

const bootstrap = async () => {
  const app = await NestFactory.create(AppModule, { bufferLogs: true })
  app.useLogger(app.get(Logger))
  app.enableShutdownHooks()

  // Browsable at /docs, raw JSON at /docs-json.
  SwaggerModule.setup('docs', app, () => createOpenApiDocument(app))

  const config = app.get(ConfigService<EnvironmentVariables, true>)
  await app.listen(config.get('PORT', { infer: true }))
}

await bootstrap()
