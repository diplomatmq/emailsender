import { Worker } from 'bullmq';
import { InvoiceRequestStatus, InvoiceStatus } from '@prisma/client';
import { match } from 'ts-pattern';

import { redisConnection } from '../config/redis';
import { findClientByEmail, findInvoiceById, updateInvoiceRequestStatus, updateInvoiceStatus } from '../models/invoice.repository';
import { EmailService } from '../services/email.service';
import { PDFService } from '../services/pdf.service';
import { PDFStorageService } from '../services/pdf-storage.service';
import { logger } from '../utils/logger';

const pdfService = new PDFService();
const emailService = new EmailService();
const pdfStorageService = new PDFStorageService();
const workerLogger = logger.child({ module: 'InvoiceWorker' });

const worker = new Worker(
  'invoice-queue',
  async job => {
    const { invoiceId, invoiceRequestId, email, total, items } = job.data;

    workerLogger.info({ jobId: job.id, invoiceId, invoiceRequestId }, 'invoice job started');

    await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.processing);
    await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.processing);

    const invoice = await findInvoiceById(BigInt(invoiceId));
    if (!invoice) {
      workerLogger.error({ jobId: job.id, invoiceId }, 'invoice not found');
      await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.failed);
      await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.failed);
      throw new Error(`Invoice ${invoiceId} not found`);
    }

    const client = await findClientByEmail(email);
    if (!client || !client.company) {
      workerLogger.error({ jobId: job.id, email }, 'client not found');
      await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.failed);
      await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.failed);
      throw new Error(`Client ${email} not found`);
    }

    workerLogger.info({ jobId: job.id, invoiceId }, 'generating pdf');

    const result = await pdfService.generatePdf({
      invoiceNumber: invoice.invoiceNumber,
      issuedDate: invoice.issuedDate.toISOString().slice(0, 10),
      total,
      items,
      client: {
        firstName: client.firstName,
        lastName: client.lastName,
        email: client.email,
        company: {
          name: client.company.name,
          address: client.company.address
        }
      },
      sender: {
        name: process.env.SENDER_NAME ?? 'Brick and Willow Design',
        address: process.env.SENDER_ADDRESS ?? 'Unknown address',
        email: process.env.SMTP_EMAIL ?? ''
      }
    });

    return match(result)
      .with({ success: true }, async ({ buffer }) => {
        workerLogger.info({ jobId: job.id, invoiceId }, 'pdf ready, sending email');

        await emailService.sendInvoiceEmail(
          email,
          buffer,
          invoice.invoiceNumber,
          `${client.firstName} ${client.lastName}`,
          total
        );

        const filePath = await pdfStorageService.savePDF(
          buffer,
          client.firstName,
          client.lastName,
          invoice.invoiceNumber
        );

        workerLogger.info({ jobId: job.id, invoiceId, filePath }, 'pdf saved to disk');

        await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.completed);
        await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.completed);

        workerLogger.info({ jobId: job.id, invoiceId }, 'invoice job completed');

        return buffer;
      })
      .with({ success: false, error: { code: 'PDF_GEN_FAILED' } }, async ({ error }) => {
        workerLogger.error({ jobId: job.id, invoiceId, error }, 'pdf generation failed');

        await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.failed);
        await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.failed);

        throw new Error(error.message);
      })
      .otherwise(async fallback => {
        workerLogger.error({ jobId: job.id, invoiceId, fallback }, 'invoice processing failed');

        await updateInvoiceStatus(BigInt(invoiceId), InvoiceStatus.failed);
        await updateInvoiceRequestStatus(BigInt(invoiceRequestId), InvoiceRequestStatus.failed);

        throw new Error('Invoice processing failed');
      });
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
