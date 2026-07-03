import cors from 'cors';
import dotenvFlow from 'dotenv-flow';
import express, { type Request, type Response } from 'express';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';

import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/error-handler';
import { healthRouter } from './routes/health.routes';
import { invoiceRouter } from './routes/invoice.routes';
import { logger } from './utils/logger';

dotenvFlow.config();

const app = express();
const port = Number(process.env.PORT ?? 3000);
const appLogger = logger.child({ module: 'app' });

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(pinoHttp({ logger: appLogger }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use(healthRouter);
app.use(invoiceRouter);
app.use(errorHandler);

if (require.main === module) {
  app.listen(port, () => {
    appLogger.info({ port }, 'server started');
  });
}

export { app };
