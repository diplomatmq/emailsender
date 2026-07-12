import swaggerJSDoc from 'swagger-jsdoc';
import { config } from './env';

export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Invoice Service API',
      version: '1.0.0',
      description: 'API for creating invoices, generating PDFs, and sending them by email.'
    },
    servers: [
      {
        url: config.apiBaseUrl
      }
    ]
  },
  apis: ['./src/routes/*.ts']
});
