declare module '@prisma/client' {
  export const Prisma: {
    Decimal: {
      new(value: string | number): unknown;
    };
  };

  export class PrismaClient {
    client: {
      findUnique: (...args: any[]) => Promise<any>;
    };
    invoiceRequest: {
      create: (...args: any[]) => Promise<any>;
      update: (...args: any[]) => Promise<any>;
    };
    invoice: {
      create: (...args: any[]) => Promise<any>;
      update: (...args: any[]) => Promise<any>;
      findUnique: (...args: any[]) => Promise<any>;
    };
  }

  export enum InvoiceStatus {
    pending = 'pending',
    processing = 'processing',
    completed = 'completed',
    failed = 'failed'
  }

  export enum InvoiceRequestStatus {
    pending = 'pending',
    queued = 'queued',
    processing = 'processing',
    completed = 'completed',
    failed = 'failed'
  }
}
