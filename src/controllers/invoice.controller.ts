import type { Request, Response } from 'express';
import { InvoiceRequestStatus, InvoiceStatus } from '@prisma/client';

import { createInvoice, createInvoiceRequest, findClientByEmail, findInvoiceById, updateInvoiceRequestStatus } from '../models/invoice.repository';
import { addInvoiceJob } from '../queues/producer';
import { buildInvoiceNumber, calculateInvoiceTotal } from '../utils/invoice';
import { invoiceSchema } from '../validators/invoice.schema';

export async function createInvoiceController(request: Request, response: Response) {
  const parsed = invoiceSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(400).json({ error: 'Invalid request body', details: parsed.error.flatten() });
  }

  const client = await findClientByEmail(parsed.data.email);

  if (!client) {
    return response.status(404).json({ error: 'Client not found' });
  }

  const invoiceNumber = buildInvoiceNumber();
  const totalAmount = calculateInvoiceTotal(parsed.data.items);
  const invoicePayload = {
    email: parsed.data.email,
    items: parsed.data.items
  };

  const invoiceRequest = await createInvoiceRequest({
    email: parsed.data.email,
    payload: invoicePayload,
    status: InvoiceRequestStatus.pending
  });

  const invoice = await createInvoice({
    clientId: client.id,
    invoiceNumber,
    issuedDate: new Date(),
    totalAmount: totalAmount.toFixed(2),
    status: InvoiceStatus.pending,
    items: parsed.data.items
  });

  await addInvoiceJob({
    invoiceId: Number(invoice.id),
    clientId: Number(client.id),
    invoiceRequestId: Number(invoiceRequest.id),
    email: parsed.data.email,
    items: parsed.data.items,
    total: totalAmount
  });

  await updateInvoiceRequestStatus(invoiceRequest.id, InvoiceRequestStatus.queued);

  return response.status(202).json({ id: invoice.id.toString(), status: 'queued' });
}

export async function getInvoiceStatusController(request: Request, response: Response) {
  const invoiceId = Number(request.params.id);

  if (!Number.isInteger(invoiceId)) {
    return response.status(400).json({ error: 'Invalid invoice id' });
  }

  const invoice = await findInvoiceById(BigInt(invoiceId));

  if (!invoice) {
    return response.status(404).json({ error: 'Invoice not found' });
  }

  return response.json({
    id: invoice.id.toString(),
    invoiceNumber: invoice.invoiceNumber,
    totalAmount: invoice.totalAmount.toString(),
    issuedDate: invoice.issuedDate,
    status: invoice.status
  });
}
