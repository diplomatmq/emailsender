import type { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

import { findInvoiceById } from '../models/invoice.repository';
import { invoiceSchema } from '../validators/invoice.schema';
import { createAndQueueInvoice } from '../services/invoice.service';

export async function createInvoiceController(request: Request, response: Response, next: NextFunction) {
  const parsed = invoiceSchema.safeParse(request.body);

  if (!parsed.success) {
    return response.status(StatusCodes.BAD_REQUEST).json({ error: 'Invalid request body', details: parsed.error.flatten() });
  }

  try {
    const result = await createAndQueueInvoice(parsed.data);
    return response.status(StatusCodes.ACCEPTED).json(result);
  } catch (error) {
    next(error);
  }
}

export async function getInvoiceStatusController(request: Request, response: Response, next: NextFunction) {
  const invoiceId = Number(request.params.id);

  if (!Number.isInteger(invoiceId)) {
    return response.status(StatusCodes.BAD_REQUEST).json({ error: 'Invalid invoice id' });
  }

  try {
    const invoice = await findInvoiceById(BigInt(invoiceId));

    if (!invoice) {
      return response.status(StatusCodes.NOT_FOUND).json({ error: 'Invoice not found' });
    }

    return response.json({
      id: invoice.id.toString(),
      invoiceNumber: invoice.invoiceNumber,
      totalAmount: invoice.totalAmount.toString(),
      issuedDate: invoice.issuedDate,
      status: invoice.status
    });
  } catch (error) {
    next(error);
  }
}
