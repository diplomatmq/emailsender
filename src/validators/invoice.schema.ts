import { z } from 'zod';

export const invoiceSchema = z.object({
  email: z.string().email(),
  items: z.array(
    z.object({
      description: z.string().min(1),
      amount: z.number().positive()
    })
  ).min(1)
});

export type InvoiceInput = z.infer<typeof invoiceSchema>;
