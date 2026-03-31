import { Router } from 'express';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { officialPaymentSchema } from '../schemas/paymentSchemas';
import { buildCommonWhere } from '../utils/filters';
import { parsePagination, parseSort } from '../utils/pagination';
import { logAudit } from '../utils/audit';

const router = Router();
router.use(authenticate);

export const ensureTotals = (payload: any) => {
  const taxAmount = payload.taxAmount ?? Number(((payload.amountBeforeTax || 0) * (payload.taxPercent || 0)) / 100);
  const totalAmount = payload.totalAmount ?? Number(payload.amountBeforeTax || 0) + Number(taxAmount);
  if (totalAmount < 0 || taxAmount < 0) throw Object.assign(new Error('Amounts cannot be negative'), { status: 400 });
  return { taxAmount, totalAmount };
};

router.get('/', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({
        query: req.query,
        dateField: 'date',
        partyField: 'clientId',
        categoryField: 'categoryId',
        projectField: 'projectId',
        tagField: 'tagId',
      }),
    };
    if (req.query.search) {
      where.OR = [
        { invoiceNumber: { contains: String(req.query.search), mode: 'insensitive' } },
        { notes: { contains: String(req.query.search), mode: 'insensitive' } },
      ];
    }
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['date', 'amountBeforeTax', 'totalAmount'], 'date');

    const [items, total, sums] = await Promise.all([
      prisma.officialPayment.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: { client: true, category: true, project: true, tag: true },
      }),
      prisma.officialPayment.count({ where }),
      prisma.officialPayment.aggregate({ where, _sum: { totalAmount: true, taxAmount: true } }),
    ]);

    res.json({
      data: items,
      pagination: { page, pageSize, total },
      totals: {
        totalOfficialIncome: sums._sum.totalAmount || new Decimal(0),
        taxCollected: sums._sum.taxAmount || new Decimal(0),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireWriteAccess, async (req, res, next) => {
  try {
    const data = officialPaymentSchema.parse(req.body);
    const totals = ensureTotals(data);
    const created = await prisma.officialPayment.create({
      data: {
        ...data,
        date: new Date(data.date),
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        createdByUserId: req.user!.id,
      },
    });
    await logAudit('OfficialPayment', created.id, 'create', req.user!.id, null, created);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const data = officialPaymentSchema.parse(req.body);
    const totals = ensureTotals(data);
    const existing = await prisma.officialPayment.findUnique({ where: { id: req.params.id } });
    const updated = await prisma.officialPayment.update({
      where: { id: req.params.id },
      data: { ...data, date: new Date(data.date), taxAmount: totals.taxAmount, totalAmount: totals.totalAmount },
    });
    await logAudit('OfficialPayment', updated.id, 'update', req.user!.id, existing, updated);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const existing = await prisma.officialPayment.findUnique({ where: { id: req.params.id } });
    await prisma.officialPayment.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    await logAudit('OfficialPayment', req.params.id, 'delete', req.user!.id, existing, null);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
