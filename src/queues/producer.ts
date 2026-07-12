import { Queue } from 'bullmq';
import { z } from 'zod';

import { redisConnection } from '../config/redis';
import { config } from '../config/env';

const invoiceItemSchema = z.object({
  description: z.string().min(1),
  amount: z.number().positive(),
});

export type InvoiceItem = z.infer<typeof invoiceItemSchema>;

export type InvoiceJobData = {
  invoiceId: number;
  clientId: number;
  invoiceRequestId: number;
  email: string;
  items: InvoiceItem[];
  total: number;
};

export const invoiceQueue = new Queue<InvoiceJobData>('invoice-queue', {
  connection: redisConnection
});

export async function addInvoiceJob(data: InvoiceJobData) {
  return invoiceQueue.add('generate-and-send-invoice', data, {
    attempts: config.queue.maxAttempts,
    backoff: {
      type: 'exponential',
      delay: config.queue.backoffDelayMs
    }
  });
}
