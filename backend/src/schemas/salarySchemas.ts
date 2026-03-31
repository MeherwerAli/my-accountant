import { z } from 'zod';

const money = z.number().nonnegative();

export const salaryPolicySchema = z.object({
  employeeId: z.string().uuid(),
  baseSalary: money,
  officialSalary: money.optional().default(0),
  cashSalary: money.optional().default(0),
  allowances: money.optional().default(0),
  cashIncentives: money.optional().default(0),
  startDate: z.string(),
  active: z.boolean().optional(),
});

export const salaryDueSchema = z.object({
  employeeId: z.string().uuid(),
  yearMonth: z.string().regex(/^\d{4}-\d{2}$/),
});

export const salaryPaymentSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.string(),
  yearMonthApplied: z.string().regex(/^\d{4}-\d{2}$/),
  amount: money,
  officialAmount: money.optional(),
  cashAmount: money.optional(),
  notes: z.string().optional(),
});

export const salaryAdvanceSchema = z.object({
  employeeId: z.string().uuid(),
  date: z.string(),
  amount: money,
  forMonth: z.string().regex(/^\d{4}-\d{2}$/).optional(), // YYYY-MM format
  notes: z.string().optional(),
});
