import { Router } from 'express';
import { Decimal } from '@prisma/client/runtime/library';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { cashPaymentSchema } from '../schemas/paymentSchemas';
import { buildCommonWhere } from '../utils/filters';
import { parsePagination, parseSort } from '../utils/pagination';
import { logAudit } from '../utils/audit';

const router = Router();
router.use(authenticate);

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
        { notes: { contains: String(req.query.search), mode: 'insensitive' } },
        { client: { name: { contains: String(req.query.search), mode: 'insensitive' } } },
      ];
    }

    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['date', 'amount', 'createdAt'], 'date');

    const [items, total, aggregateTotal] = await Promise.all([
      prisma.cashPayment.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: { client: true, category: true, project: true, tag: true },
      }),
      prisma.cashPayment.count({ where }),
      prisma.cashPayment.aggregate({ where, _sum: { amount: true } }),
    ]);

    const totalsByClient = await prisma.cashPayment.groupBy({
      by: ['clientId'],
      where,
      _sum: { amount: true },
    });
    const totalsByMonth = await prisma.cashPayment.groupBy({
      by: ['clientId', 'date'],
      where,
      _sum: { amount: true },
    });

    res.json({
      data: items,
      pagination: { page, pageSize, total },
      totals: {
        totalCash: aggregateTotal._sum.amount || new Decimal(0),
        byClient: totalsByClient,
        byMonth: totalsByMonth,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireWriteAccess, async (req, res, next) => {
  try {
    const data = cashPaymentSchema.parse(req.body);
    const created = await prisma.cashPayment.create({
      data: {
        ...data,
        date: new Date(data.date),
        createdByUserId: req.user!.id,
      },
    });
    await logAudit('CashPayment', created.id, 'create', req.user!.id, null, created);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const data = cashPaymentSchema.parse(req.body);
    const existing = await prisma.cashPayment.findUnique({ where: { id: req.params.id } });
    const updated = await prisma.cashPayment.update({
      where: { id: req.params.id },
      data: { ...data, date: new Date(data.date) },
    });
    await logAudit('CashPayment', updated.id, 'update', req.user!.id, existing, updated);
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const existing = await prisma.cashPayment.findUnique({ where: { id: req.params.id } });
    await prisma.cashPayment.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    await logAudit('CashPayment', req.params.id, 'delete', req.user!.id, existing, null);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

export default router;
