import { InvoiceRequestStatus, InvoiceStatus } from '@prisma/client';
import { StatusCodes } from 'http-status-codes';

import { prisma } from '../config/prisma';
import { findClientByEmail } from '../models/invoice.repository';
import { buildInvoiceNumber, calculateInvoiceTotal } from '../utils/invoice';
import { addInvoiceJob } from '../queues/producer';
import { AppError } from '../errors/app-error';
import type { InvoiceInput } from '../validators/invoice.schema';

export async function createAndQueueInvoice(input: InvoiceInput) {
  // Find client
  const client = await findClientByEmail(input.email);
  if (!client) {
    throw new AppError('Client not found', StatusCodes.NOT_FOUND);
  }

  const invoiceNumber = buildInvoiceNumber();
  const totalAmount = calculateInvoiceTotal(input.items);

  // Atomic DB transaction: create invoiceRequest and invoice
  const { invoiceRequest, invoice } = await prisma.$transaction(async tx => {
    const invoiceRequest = await tx.invoiceRequest.create({
      data: {
        email: input.email,
        payload: input,
        status: InvoiceRequestStatus.pending,
      },
    });

    const invoice = await tx.invoice.create({
      data: {
        clientId: client.id,
        invoiceNumber,
        issuedDate: new Date(),
        totalAmount: totalAmount.toFixed(2),
        status: InvoiceStatus.pending,
        items: input.items,
      },
    });

    return { invoiceRequest, invoice };
  });

  // Now add job to queue
  try {
    await addInvoiceJob({
      invoiceId: Number(invoice.id),
      clientId: Number(client.id),
      invoiceRequestId: Number(invoiceRequest.id),
      email: input.email,
      items: input.items,
      total: totalAmount,
    });

    // Update status to queued
    await prisma.invoiceRequest.update({
      where: { id: invoiceRequest.id },
      data: { status: InvoiceRequestStatus.queued },
    });
  } catch (queueError) {
    // If queue fails, mark both as failed
    await prisma.$transaction(async tx => {
      await tx.invoice.update({
        where: { id: invoice.id },
        data: { status: InvoiceStatus.failed },
      });
      await tx.invoiceRequest.update({
        where: { id: invoiceRequest.id },
        data: { status: InvoiceRequestStatus.failed },
      });
    });

    throw new AppError('Failed to queue invoice', StatusCodes.INTERNAL_SERVER_ERROR);
  }

  return { id: invoice.id.toString(), status: 'queued' };
}
