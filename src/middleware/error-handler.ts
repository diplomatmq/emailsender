import type { ErrorRequestHandler } from 'express';
import { StatusCodes } from 'http-status-codes';

import { logger } from '../utils/logger';
import { AppError } from '../errors/app-error';

export const errorHandler: ErrorRequestHandler = (error, request, response, _next) => {
  let statusCode = StatusCodes.INTERNAL_SERVER_ERROR;
  let message = 'Internal Server Error';

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof Error) {
    message = error.message;
  }

  const errorLogger = logger.child({ module: 'error-handler' });
  errorLogger.error({ error, path: request.path, method: request.method }, 'request failed');

  response.status(statusCode).json({
    error: message
  });
};
