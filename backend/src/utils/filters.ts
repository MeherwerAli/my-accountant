import dayjs from 'dayjs';
import { Prisma } from '@prisma/client';

type DateRange = { gte?: Date; lte?: Date };

type CommonFilterArgs = {
  query: Record<string, any>;
  dateField?: string;
  partyField?: string;
  categoryField?: string;
  projectField?: string;
  tagField?: string;
};

const presetToRange = (preset?: string): DateRange => {
  if (!preset) return {};
  const now = dayjs();
  switch (preset) {
    case 'today':
      return { gte: now.startOf('day').toDate(), lte: now.endOf('day').toDate() };
    case 'this_week':
      return { gte: now.startOf('week').toDate(), lte: now.endOf('week').toDate() };
    case 'this_month':
      return { gte: now.startOf('month').toDate(), lte: now.endOf('month').toDate() };
    case 'last_month': {
      const last = now.subtract(1, 'month');
      return { gte: last.startOf('month').toDate(), lte: last.endOf('month').toDate() };
    }
    case 'this_year':
      return { gte: now.startOf('year').toDate(), lte: now.endOf('year').toDate() };
    default:
      return {};
  }
};

export const buildDateFilter = (query: Record<string, any>): DateRange => {
  const presetRange = presetToRange(query.datePreset as string | undefined);
  const range: DateRange = { ...presetRange };
  if (query.startDate) range.gte = dayjs(query.startDate as string).toDate();
  if (query.endDate) range.lte = dayjs(query.endDate as string).toDate();
  return range;
};

export const buildCommonWhere = ({ query, dateField = 'date', partyField, categoryField, projectField, tagField }: CommonFilterArgs) => {
  const dateRange = buildDateFilter(query);
  const where: Prisma.InputJsonObject = {};

  if (Object.keys(dateRange).length) {
    (where as any)[dateField] = dateRange;
  }

  if (partyField && query.partyIds) {
    const ids = String(query.partyIds)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (ids.length) {
      (where as any)[partyField] = { in: ids };
    }
  }

  if (categoryField && query.categoryIds) {
    const ids = String(query.categoryIds)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (ids.length) (where as any)[categoryField] = { in: ids };
  }

  if (projectField && query.projectIds) {
    const ids = String(query.projectIds)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (ids.length) (where as any)[projectField] = { in: ids };
  }

  if (tagField && query.tagIds) {
    const ids = String(query.tagIds)
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    if (ids.length) (where as any)[tagField] = { in: ids };
  }

  return where;
};
