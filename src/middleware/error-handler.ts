import type { ErrorRequestHandler } from 'express';

import { logger } from '../utils/logger';

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  const statusCode = typeof (error as { statusCode?: number }).statusCode === 'number'
    ? (error as { statusCode: number }).statusCode
    : 500;
  const message = error instanceof Error ? error.message : 'Internal Server Error';
  const errorLogger = logger.child({ module: 'error-handler' });

  errorLogger.error({ error, path: request.path, method: request.method }, 'request failed');

  response.status(statusCode).json({
    error: message
  });
};
