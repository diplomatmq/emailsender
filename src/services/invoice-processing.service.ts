import { InvoiceRequestStatus, InvoiceStatus } from '@prisma/client';
import { match } from 'ts-pattern';

import { prisma } from '../config/prisma';
import { findClientByEmail, findInvoiceById } from '../models/invoice.repository';
import { PDFService } from './pdf.service';
import { PDFStorageService } from './pdf-storage.service';
import { EmailService } from './email.service';
import { config } from '../config/env';
import { logger } from '../utils/logger';
import type { InvoiceJobData } from '../queues/producer';

const pdfService = new PDFService();
const pdfStorageService = new PDFStorageService();
const emailService = new EmailService();
const serviceLogger = logger.child({ module: 'InvoiceProcessingService' });

export async function processInvoiceJob(data: InvoiceJobData, jobId: string) {
  serviceLogger.info({ jobId, invoiceId: data.invoiceId, invoiceRequestId: data.invoiceRequestId }, 'invoice job started');

  // Update status to processing
  await prisma.$transaction(async tx => {
    await tx.invoice.update({
      where: { id: BigInt(data.invoiceId) },
      data: { status: InvoiceStatus.processing },
    });
    await tx.invoiceRequest.update({
      where: { id: BigInt(data.invoiceRequestId) },
      data: { status: InvoiceRequestStatus.processing },
    });
  });

  const invoice = await findInvoiceById(BigInt(data.invoiceId));
  if (!invoice) {
    serviceLogger.error({ jobId, invoiceId: data.invoiceId }, 'invoice not found');
    await prisma.$transaction(async tx => {
      await tx.invoice.update({
        where: { id: BigInt(data.invoiceId) },
        data: { status: InvoiceStatus.failed },
      });
      await tx.invoiceRequest.update({
        where: { id: BigInt(data.invoiceRequestId) },
        data: { status: InvoiceRequestStatus.failed },
      });
    });
    throw new Error(`Invoice ${data.invoiceId} not found`);
  }

  const client = await findClientByEmail(data.email);
  if (!client || !client.company) {
    serviceLogger.error({ jobId, email: data.email }, 'client not found');
    await prisma.$transaction(async tx => {
      await tx.invoice.update({
        where: { id: BigInt(data.invoiceId) },
        data: { status: InvoiceStatus.failed },
      });
      await tx.invoiceRequest.update({
        where: { id: BigInt(data.invoiceRequestId) },
        data: { status: InvoiceRequestStatus.failed },
      });
    });
    throw new Error(`Client ${data.email} not found`);
  }

  serviceLogger.info({ jobId, invoiceId: data.invoiceId }, 'generating pdf');
  const result = await pdfService.generatePdf({
    invoiceNumber: invoice.invoiceNumber,
    issuedDate: invoice.issuedDate.toISOString().slice(0, 10),
    total: data.total,
    items: data.items,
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
      name: config.senderName,
      address: config.senderAddress,
      email: config.smtp.email
    }
  });

  return await match(result)
    .with({ success: true }, async ({ buffer }) => {
      serviceLogger.info({ jobId, invoiceId: data.invoiceId }, 'pdf generated, saving to disk');

      // Save PDF first
      const filePath = await pdfStorageService.savePDF(
        buffer,
        client.firstName,
        client.lastName,
        invoice.invoiceNumber
      );

      serviceLogger.info({ jobId, invoiceId: data.invoiceId, filePath }, 'pdf saved, sending email');

      // Then send email
      await emailService.sendInvoiceEmail(
        data.email,
        buffer,
        invoice.invoiceNumber,
        `${client.firstName} ${client.lastName}`,
        data.total
      );

      // Update status to completed
      await prisma.$transaction(async tx => {
        await tx.invoice.update({
          where: { id: BigInt(data.invoiceId) },
          data: { status: InvoiceStatus.completed },
        });
        await tx.invoiceRequest.update({
          where: { id: BigInt(data.invoiceRequestId) },
          data: { status: InvoiceRequestStatus.completed },
        });
      });

      serviceLogger.info({ jobId, invoiceId: data.invoiceId }, 'invoice job completed');

      return buffer;
    })
    .with({ success: false, error: { code: 'PDF_GEN_FAILED' } }, async ({ error }) => {
      serviceLogger.error({ jobId, invoiceId: data.invoiceId, error }, 'pdf generation failed');

      await prisma.$transaction(async tx => {
        await tx.invoice.update({
          where: { id: BigInt(data.invoiceId) },
          data: { status: InvoiceStatus.failed },
        });
        await tx.invoiceRequest.update({
          where: { id: BigInt(data.invoiceRequestId) },
          data: { status: InvoiceRequestStatus.failed },
        });
      });

      throw new Error(error.message);
    })
    .otherwise(async fallback => {
      serviceLogger.error({ jobId, invoiceId: data.invoiceId, fallback }, 'invoice processing failed');

      await prisma.$transaction(async tx => {
        await tx.invoice.update({
          where: { id: BigInt(data.invoiceId) },
          data: { status: InvoiceStatus.failed },
        });
        await tx.invoiceRequest.update({
          where: { id: BigInt(data.invoiceRequestId) },
          data: { status: InvoiceRequestStatus.failed },
        });
      });

      throw new Error('Invoice processing failed');
    });
}
