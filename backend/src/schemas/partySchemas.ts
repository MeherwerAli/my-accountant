import { z } from 'zod';

export const clientSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  openingBalance: z.number().nonnegative().optional(),
});

export const vendorSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().optional(),
  openingBalance: z.number().nonnegative().optional(),
});

export const employeeSchema = z.object({
  name: z.string().min(1),
  email: z.string().email().optional().or(z.literal('')),
  position: z.string().optional(),
  startDate: z.string().optional(),
});

export const taxonomySchema = z.object({
  name: z.string().min(1),
});
