import cors from 'cors';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger';
import { config } from './config/env';
import { errorHandler } from './middleware/error-handler';
import { healthRouter } from './routes/health.routes';
import { invoiceRouter } from './routes/invoice.routes';
import { logger } from './utils/logger';

const app = express();
const appLogger = logger.child({ module: 'app' });

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger: appLogger }));

// Conditionally enable Swagger
if (config.enableSwagger) {
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
}

app.use(healthRouter);
app.use(invoiceRouter);
app.use(errorHandler);

if (require.main === module) {
  app.listen(config.port, () => {
    appLogger.info({ port: config.port }, 'server started');
  });
}

export { app };
