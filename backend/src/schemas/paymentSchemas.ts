import { z } from 'zod';

const money = z.number().nonnegative();

export const cashPaymentSchema = z.object({
  date: z.string(),
  clientId: z.string().uuid(),
  amount: money,
  currency: z.string().default('AED'),
  notes: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  tagId: z.string().uuid().optional(),
  attachmentUrl: z.string().url().optional(),
  invoiceId: z.string().uuid().optional(),
});

export const officialPaymentSchema = z.object({
  date: z.string(),
  clientId: z.string().uuid(),
  invoiceNumber: z.string().min(1),
  amountBeforeTax: money,
  taxPercent: z.number().min(0),
  taxAmount: z.number().min(0).optional(),
  totalAmount: z.number().min(0).optional(),
  paymentMethod: z.enum(['bank_transfer', 'card', 'cheque', 'other']),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
  categoryId: z.string().uuid().optional(),
  projectId: z.string().uuid().optional(),
  tagId: z.string().uuid().optional(),
  attachmentUrl: z.string().url().optional(),
  invoiceId: z.string().uuid().optional(),
});
