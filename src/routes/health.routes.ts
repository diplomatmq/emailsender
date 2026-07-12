import { Router, type Request, type Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { prisma } from '../config/prisma';
import Redis from 'ioredis';
import { config } from '../config/env';

export const healthRouter = Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Liveness probe
 *     description: Returns the service liveness status
 *     responses:
 *       200:
 *         description: Service is alive
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ok
 */
healthRouter.get('/health', (_request: Request, response: Response) => {
  response.json({ status: 'ok' });
});

/**
 * @openapi
 * /ready:
 *   get:
 *     summary: Readiness probe
 *     description: Checks if the service is ready to accept traffic (connects to Postgres and Redis)
 *     responses:
 *       200:
 *         description: Service is ready
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: ready
 *       503:
 *         description: Service is not ready
 */
healthRouter.get('/ready', async (_request: Request, response: Response) => {
  try {
    // Check Postgres
    await prisma.$queryRaw`SELECT 1`;

    // Check Redis
    const redis = new Redis(config.redisUrl);
    await redis.ping();
    await redis.quit();

    return response.json({ status: 'ready' });
  } catch (error) {
    return response.status(StatusCodes.SERVICE_UNAVAILABLE).json({ status: 'unavailable', error: (error as Error).message });
  }
});
