import type { INestApplication } from '@nestjs/common'
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger'
import { INTERNAL_KEY_HEADER, INTERNAL_KEY_SCHEME } from '../common/internal-api/internal-api.js'

export const createOpenApiDocument = (app: INestApplication): OpenAPIObject => {
  const config = new DocumentBuilder()
    .setTitle('Slotkeeper API')
    .setVersion('0.1.0')
    .addBearerAuth()
    // Try requests in /docs via Authorize with the INTERNAL_API_KEY value.
    .addApiKey({ type: 'apiKey', in: 'header', name: INTERNAL_KEY_HEADER }, INTERNAL_KEY_SCHEME)
    .build()
  return SwaggerModule.createDocument(app, config)
}
