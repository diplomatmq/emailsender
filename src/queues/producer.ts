import { Queue } from 'bullmq';

import { redisConnection } from '../config/redis';

export type InvoiceJobData = {
  invoiceId: number;
  clientId: number;
  invoiceRequestId: number;
  email: string;
  items: any[];
  total: number;
};

export const invoiceQueue = new Queue<InvoiceJobData>('invoice-queue', {
  connection: redisConnection
});

export async function addInvoiceJob(data: InvoiceJobData) {
  return invoiceQueue.add('generate-and-send-invoice', data, {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000
    }
  });
}
