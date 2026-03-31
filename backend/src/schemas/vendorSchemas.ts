import { z } from 'zod';

const money = z.number().nonnegative();

export const vendorBillSchema = z.object({
  vendorId: z.string().uuid(),
  billNumber: z.string().min(1),
  billDate: z.string(),
  dueDate: z.string(),
  amount: money,
  paymentType: z.enum(['cash', 'official']).optional(),
  taxAmount: money.optional(),
  totalAmount: money.optional(),
  status: z.enum(['unpaid', 'partially_paid', 'paid', 'overdue']).optional(),
  notes: z.string().optional(),
});

export const vendorPaymentSchema = z.object({
  vendorId: z.string().uuid(),
  date: z.string(),
  amount: money,
  method: z.enum(['bank_transfer', 'card', 'cheque', 'other']),
  referenceNumber: z.string().optional(),
  notes: z.string().optional(),
});

export const vendorAllocationSchema = z.object({
  vendorBillId: z.string().uuid(),
  vendorPaymentId: z.string().uuid(),
  allocatedAmount: money,
});
