export type Pagination = {
  page: number;
  pageSize: number;
  skip: number;
  take: number;
};

export const parsePagination = (query: Record<string, any>): Pagination => {
  const page = Math.max(Number(query.page) || 1, 1);
  const pageSize = Math.min(Math.max(Number(query.pageSize) || 20, 1), 100);
  return { page, pageSize, skip: (page - 1) * pageSize, take: pageSize };
};

export const parseSort = (query: Record<string, any>, allowed: string[], defaultSort: string) => {
  const sortBy = allowed.includes(String(query.sortBy)) ? String(query.sortBy) : defaultSort;
  const sortOrder = String(query.sortOrder).toLowerCase() === 'asc' ? 'asc' : 'desc';
  return { sortBy, sortOrder } as const;
};
