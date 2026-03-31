import { z } from 'zod';

const money = z.number().nonnegative();

export const invoiceLineItemSchema = z.object({
  description: z.string().min(1),
  qty: z.number().positive(),
  rate: money,
});

export const invoiceSchema = z.object({
  clientId: z.string().uuid(),
  invoiceNumber: z.string().min(1),
  invoiceDate: z.string(),
  dueDate: z.string(),
  status: z.enum(['draft', 'sent', 'partially_paid', 'paid', 'overdue']).optional(),
  taxPercent: z.number().min(0).optional(),
  taxAmount: z.number().min(0).optional(),
  subtotal: money.optional(),
  totalAmount: money.optional(),
  notes: z.string().optional(),
  lineItems: z.array(invoiceLineItemSchema).nonempty(),
});

export const invoiceAllocationSchema = z.object({
  paymentSourceType: z.enum(['CASH', 'OFFICIAL']),
  paymentSourceId: z.string().uuid(),
  allocatedAmount: money,
});
