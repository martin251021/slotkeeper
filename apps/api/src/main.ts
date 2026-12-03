import 'reflect-metadata'
import { ConfigService } from '@nestjs/config'
import { NestFactory } from '@nestjs/core'
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger'
import { Logger } from 'nestjs-pino'
import { AppModule } from './app.module.js'
import type { EnvironmentVariables } from './config/env.validation.js'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true })
  app.useLogger(app.get(Logger))
  app.enableShutdownHooks()

  // OpenAPI spec: browsable at /docs, raw JSON at /docs-json (source for the web app's types).
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Slotkeeper API')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build()
  SwaggerModule.setup('docs', app, () => SwaggerModule.createDocument(app, swaggerConfig))

  const config = app.get(ConfigService<EnvironmentVariables, true>)
  await app.listen(config.get('PORT', { infer: true }))
}

await bootstrap()
