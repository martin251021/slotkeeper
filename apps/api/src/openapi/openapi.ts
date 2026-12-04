import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger'

/** The API's OpenAPI document: served at /docs and written to openapi.json for the web app's types. */
export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const config = new DocumentBuilder()
    .setTitle('Slotkeeper API')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build()
  return SwaggerModule.createDocument(app, config)
}
