import { buildDateFilter, buildCommonWhere } from '../utils/filters';
import { parsePagination, parseSort } from '../utils/pagination';
import { ensureTotals } from '../routes/officialPayments';
import { computeTotals } from '../routes/invoices';

describe('pagination helpers', () => {
  it('parses defaults and caps pageSize', () => {
    const p = parsePagination({});
    expect(p.page).toBe(1);
    expect(p.pageSize).toBe(20);
    const capped = parsePagination({ page: '2', pageSize: '500' });
    expect(capped.page).toBe(2);
    expect(capped.pageSize).toBe(100);
  });

  it('parses sorting with allowlist', () => {
    const sort = parseSort({ sortBy: 'amount', sortOrder: 'asc' }, ['amount', 'date'], 'date');
    expect(sort).toEqual({ sortBy: 'amount', sortOrder: 'asc' });
    const fallback = parseSort({ sortBy: 'unknown', sortOrder: 'desc' }, ['amount'], 'amount');
    expect(fallback.sortBy).toBe('amount');
  });
});

describe('date and filter helpers', () => {
  it('builds date range from preset and overrides', () => {
    const preset = buildDateFilter({ datePreset: 'today' });
    expect(preset.gte).toBeInstanceOf(Date);
    const custom = buildDateFilter({ startDate: '2023-01-01', endDate: '2023-01-10' });
    expect(custom.gte?.toISOString().startsWith('2023-01-01')).toBe(true);
    expect(custom.lte?.toISOString().startsWith('2023-01-10')).toBe(true);
  });

  it('builds common where for parties/categories/projects/tags', () => {
    const where = buildCommonWhere({
      query: {
        partyIds: 'a,b',
        categoryIds: 'c',
        projectIds: 'p',
        tagIds: 't1,t2',
      },
      dateField: 'date',
      partyField: 'clientId',
      categoryField: 'categoryId',
      projectField: 'projectId',
      tagField: 'tagId',
    });
    expect((where as any).clientId.in).toContain('a');
    expect((where as any).categoryId.in).toContain('c');
    expect((where as any).projectId.in).toContain('p');
    expect((where as any).tagId.in).toContain('t2');
  });
});

describe('official payment totals', () => {
  it('computes tax and total when omitted', () => {
    const totals = ensureTotals({ amountBeforeTax: 100, taxPercent: 5 });
    expect(totals.taxAmount).toBe(5);
    expect(totals.totalAmount).toBe(105);
  });

  it('throws on negative totals', () => {
    expect(() => ensureTotals({ amountBeforeTax: -10, taxPercent: 5 })).toThrow('Amounts cannot be negative');
  });
});

describe('invoice totals', () => {
  it('computes subtotal/tax/total', () => {
    const totals = computeTotals(
      [
        { qty: 2, rate: 50 },
        { qty: 1, rate: 100 },
      ],
      5
    );
    expect(totals.subtotal).toBe(200);
    expect(totals.taxAmount).toBe(10);
    expect(totals.totalAmount).toBe(210);
  });
});
