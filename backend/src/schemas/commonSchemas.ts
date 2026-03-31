import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.string().optional(),
  pageSize: z.string().optional(),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const dateFilterSchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  datePreset: z.enum(['today', 'this_week', 'this_month', 'last_month', 'this_year']).optional(),
});

export const partyFilterSchema = z.object({
  partyIds: z.string().optional(),
});

export const categoryFilterSchema = z.object({
  categoryIds: z.string().optional(),
  projectIds: z.string().optional(),
  tagIds: z.string().optional(),
});
