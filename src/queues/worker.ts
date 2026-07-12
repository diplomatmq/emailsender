import { Worker } from 'bullmq';

import { redisConnection } from '../config/redis';
import { logger } from '../utils/logger';
import { processInvoiceJob } from '../services/invoice-processing.service';

const workerLogger = logger.child({ module: 'InvoiceWorker' });

const worker = new Worker(
  'invoice-queue',
  async job => {
    await processInvoiceJob(job.data, job.id);
  },
  {
    connection: redisConnection
  }
);

worker.on('completed', job => {
  workerLogger.info({ jobId: job.id }, 'invoice job completed event');
});

worker.on('failed', (job, error) => {
  workerLogger.error({ jobId: job?.id, error }, 'invoice job failed permanently');
});

if (require.main === module) {
  workerLogger.info('invoice worker started');
}
