import { Router } from 'express';
import dayjs from 'dayjs';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { vendorBillSchema, vendorPaymentSchema, vendorAllocationSchema } from '../schemas/vendorSchemas';
import { parsePagination, parseSort } from '../utils/pagination';
import { buildCommonWhere } from '../utils/filters';
import { logAudit } from '../utils/audit';

const router = Router();
router.use(authenticate);

const refreshBillStatus = async (billId: string) => {
  const bill = await prisma.vendorBill.findUnique({ where: { id: billId }, include: { allocations: true } });
  if (!bill) return;
  const allocated = bill.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
  const remaining = Number(bill.amount) - allocated;
  let status = bill.status;
  if (remaining <= 0) status = 'paid';
  else if (allocated > 0) status = 'partially_paid';
  else status = 'unpaid';
  if (dayjs(bill.dueDate).isBefore(dayjs()) && remaining > 0) status = 'overdue';
  await prisma.vendorBill.update({ where: { id: billId }, data: { status } });
};

router.get('/vendor-bills', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'billDate', partyField: 'vendorId' }),
    };
    
    // Filter by payment type
    if (req.query.paymentType === 'cash') {
      where.paymentType = 'cash';
    } else if (req.query.paymentType === 'official') {
      where.OR = [
        { paymentType: 'official' },
        { paymentType: null }
      ];
    }
    
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['billDate', 'amount', 'dueDate'], 'billDate');
    const [items, total] = await Promise.all([
      prisma.vendorBill.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: { vendor: true, allocations: true },
      }),
      prisma.vendorBill.count({ where }),
    ]);
    const data = items.map((bill) => {
      const allocated = bill.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
      return { ...bill, allocated, remaining: Number(bill.amount) - allocated };
    });
    res.json({ data, pagination: { page, pageSize, total } });
  } catch (err) {
    next(err);
  }
});

router.post('/vendor-bills', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = vendorBillSchema.parse(req.body);
    const bill = await prisma.vendorBill.create({
      data: {
        ...parsed,
        billDate: new Date(parsed.billDate),
        dueDate: new Date(parsed.dueDate),
      },
    });
    await logAudit('VendorBill', bill.id, 'create', req.user!.id, null, bill);
    res.status(201).json(bill);
  } catch (err) {
    next(err);
  }
});

router.put('/vendor-bills/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = vendorBillSchema.parse(req.body);
    const existing = await prisma.vendorBill.findUnique({ where: { id: req.params.id } });
    const bill = await prisma.vendorBill.update({
      where: { id: req.params.id },
      data: { ...parsed, billDate: new Date(parsed.billDate), dueDate: new Date(parsed.dueDate) },
    });
    await refreshBillStatus(bill.id);
    await logAudit('VendorBill', bill.id, 'update', req.user!.id, existing, bill);
    res.json(bill);
  } catch (err) {
    next(err);
  }
});

router.delete('/vendor-bills/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const existing = await prisma.vendorBill.findUnique({ where: { id: req.params.id } });
    await prisma.vendorBill.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    await logAudit('VendorBill', req.params.id, 'delete', req.user!.id, existing, null);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/vendor-bills/:id/status', requireWriteAccess, async (req, res, next) => {
  try {
    const { status } = req.body;
    const existing = await prisma.vendorBill.findUnique({ where: { id: req.params.id } });
    const bill = await prisma.vendorBill.update({
      where: { id: req.params.id },
      data: { status },
    });
    await logAudit('VendorBill', bill.id, 'update', req.user!.id, existing, bill);
    res.json(bill);
  } catch (err) {
    next(err);
  }
});

router.get('/vendor-payments', async (req, res, next) => {
  try {
    const where = buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'vendorId' }) as any;
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['date', 'amount'], 'date');
    const [items, total] = await Promise.all([
      prisma.vendorPayment.findMany({ where, skip, take, orderBy: { [sortBy]: sortOrder }, include: { vendor: true, allocations: true } }),
      prisma.vendorPayment.count({ where }),
    ]);
    res.json({ data: items, pagination: { page, pageSize, total } });
  } catch (err) {
    next(err);
  }
});

router.post('/vendor-payments', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = vendorPaymentSchema.parse(req.body);
    const payment = await prisma.vendorPayment.create({ data: { ...parsed, date: new Date(parsed.date) } });
    await logAudit('VendorPayment', payment.id, 'create', req.user!.id, null, payment);
    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
});

router.post('/vendor-allocations', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = vendorAllocationSchema.parse(req.body);
    const bill = await prisma.vendorBill.findUnique({ where: { id: parsed.vendorBillId }, include: { allocations: true } });
    if (!bill) return res.status(404).json({ error: { message: 'Bill not found' } });
    const allocated = bill.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
    const remaining = Number(bill.amount) - allocated;
    if (parsed.allocatedAmount > remaining) return res.status(400).json({ error: { message: 'Allocation exceeds remaining' } });
    const payment = await prisma.vendorPayment.findUnique({ where: { id: parsed.vendorPaymentId } });
    if (!payment) return res.status(400).json({ error: { message: 'Payment not found' } });

    const allocation = await prisma.vendorPaymentAllocation.create({ data: parsed });
    await refreshBillStatus(parsed.vendorBillId);
    await logAudit('VendorPaymentAllocation', allocation.id, 'create', req.user!.id, null, allocation);
    res.status(201).json(allocation);
  } catch (err) {
    next(err);
  }
});

export default router;
