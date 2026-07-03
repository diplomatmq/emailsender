import type { InvoiceRequestStatus, InvoiceStatus } from '@prisma/client';

import { prisma } from '../config/prisma';

export async function findClientByEmail(email: string) {
  return prisma.client.findUnique({
    where: { email },
    include: {
      company: true
    }
  });
}

export async function createInvoiceRequest(data: {
  email: string;
  payload: unknown;
  status: InvoiceRequestStatus;
}) {
  return prisma.invoiceRequest.create({
    data: {
      email: data.email,
      payload: data.payload as never,
      status: data.status
    }
  });
}

export async function createInvoice(data: {
  clientId: bigint;
  invoiceNumber: string;
  issuedDate: Date;
  totalAmount: string;
  status: InvoiceStatus;
  items: unknown;
}) {
  return prisma.invoice.create({
    data: {
      clientId: data.clientId,
      invoiceNumber: data.invoiceNumber,
      issuedDate: data.issuedDate,
      totalAmount: data.totalAmount,
      status: data.status,
      items: data.items as never
    }
  });
}

export async function updateInvoiceStatus(id: bigint, status: InvoiceStatus) {
  return prisma.invoice.update({
    where: { id },
    data: { status }
  });
}

export async function updateInvoiceRequestStatus(id: bigint, status: InvoiceRequestStatus) {
  return prisma.invoiceRequest.update({
    where: { id },
    data: { status }
  });
}

export async function findInvoiceById(id: bigint) {
  return prisma.invoice.findUnique({
    where: { id },
    include: {
      client: {
        include: {
          company: true
        }
      }
    }
  });
}
