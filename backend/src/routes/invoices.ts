import { Router } from 'express';
import { Decimal } from '@prisma/client/runtime/library';
import dayjs from 'dayjs';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { invoiceSchema, invoiceAllocationSchema } from '../schemas/invoiceSchemas';
import { buildCommonWhere } from '../utils/filters';
import { parsePagination, parseSort } from '../utils/pagination';
import { logAudit } from '../utils/audit';

const router = Router();
router.use(authenticate);

export const computeTotals = (items: { qty: number; rate: number }[], taxPercent?: number) => {
  const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
  const taxAmount = taxPercent ? (subtotal * taxPercent) / 100 : 0;
  const totalAmount = subtotal + taxAmount;
  return { subtotal, taxAmount, totalAmount };
};

export const refreshInvoiceStatus = async (invoiceId: string) => {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) return;
  const allocations = await prisma.invoicePaymentAllocation.aggregate({
    where: { invoiceId },
    _sum: { allocatedAmount: true },
  });
  const allocated = Number(allocations._sum.allocatedAmount || 0);
  const remaining = Number(invoice.totalAmount) - allocated;
  let status = invoice.status;
  if (remaining <= 0) status = 'paid';
  else if (allocated > 0) status = 'partially_paid';
  else status = invoice.status === 'draft' ? 'draft' : 'sent';
  if (dayjs(invoice.dueDate).isBefore(dayjs()) && remaining > 0) status = 'overdue';
  await prisma.invoice.update({ where: { id: invoiceId }, data: { status } });
};

router.get('/', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'invoiceDate', partyField: 'clientId' }),
    };
    if (req.query.status) where.status = req.query.status;
    
    // Filter by payment type (cash = no tax, official = has tax)
    if (req.query.paymentType === 'cash') {
      where.OR = [
        { taxPercent: null },
        { taxPercent: 0 }
      ];
    } else if (req.query.paymentType === 'official') {
      where.taxPercent = { gt: 0 };
    }
    
    const { skip, take, page, pageSize } = parsePagination(req.query);
    const { sortBy, sortOrder } = parseSort(req.query, ['invoiceDate', 'totalAmount', 'dueDate'], 'invoiceDate');

    const [items, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take,
        orderBy: { [sortBy]: sortOrder },
        include: { client: true, lineItems: true, allocations: true },
      }),
      prisma.invoice.count({ where }),
    ]);

    const withOutstanding = await Promise.all(
      items.map(async (invoice) => {
        const allocated = invoice.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
        return { ...invoice, allocated, remaining: Number(invoice.totalAmount) - allocated };
      })
    );

    res.json({ data: withOutstanding, pagination: { page, pageSize, total } });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { client: true, lineItems: true, allocations: true },
    });
    if (!invoice) return res.status(404).json({ error: { message: 'Invoice not found' } });
    const allocated = invoice.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
    res.json({ ...invoice, allocated, remaining: Number(invoice.totalAmount) - allocated });
  } catch (err) {
    next(err);
  }
});

router.post('/', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = invoiceSchema.parse(req.body);
    const totals = computeTotals(parsed.lineItems, parsed.taxPercent);
    
    // Handle base64 encoded attachments if provided
    const attachments = req.body.attachments || [];
    
    const invoice = await prisma.invoice.create({
      data: {
        clientId: parsed.clientId,
        invoiceNumber: parsed.invoiceNumber,
        invoiceDate: new Date(parsed.invoiceDate),
        dueDate: new Date(parsed.dueDate),
        status: parsed.status ?? 'sent',
        subtotal: totals.subtotal,
        taxPercent: parsed.taxPercent,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        notes: parsed.notes,
        attachments: attachments,
        lineItems: { createMany: { data: parsed.lineItems.map((li) => ({ ...li, lineTotal: li.qty * li.rate })) } },
      },
      include: { lineItems: true },
    });
    await logAudit('Invoice', invoice.id, 'create', req.user!.id, null, invoice);
    res.status(201).json(invoice);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = invoiceSchema.parse(req.body);
    const totals = computeTotals(parsed.lineItems, parsed.taxPercent);
    const existing = await prisma.invoice.findUnique({ where: { id: req.params.id }, include: { lineItems: true } });
    
    // Handle base64 encoded attachments if provided
    const attachments = req.body.attachments !== undefined ? req.body.attachments : existing?.attachments || [];
    
    const invoice = await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        clientId: parsed.clientId,
        invoiceNumber: parsed.invoiceNumber,
        invoiceDate: new Date(parsed.invoiceDate),
        dueDate: new Date(parsed.dueDate),
        status: parsed.status ?? 'sent',
        subtotal: totals.subtotal,
        taxPercent: parsed.taxPercent,
        taxAmount: totals.taxAmount,
        totalAmount: totals.totalAmount,
        notes: parsed.notes,
        attachments: attachments,
        lineItems: {
          deleteMany: {},
          createMany: { data: parsed.lineItems.map((li) => ({ ...li, lineTotal: li.qty * li.rate })) },
        },
      },
      include: { lineItems: true },
    });
    await refreshInvoiceStatus(invoice.id);
    await logAudit('Invoice', invoice.id, 'update', req.user!.id, existing, invoice);
    res.json(invoice);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/allocations', requireWriteAccess, async (req, res, next) => {
  try {
    const allocation = invoiceAllocationSchema.parse(req.body);
    const invoice = await prisma.invoice.findUnique({ where: { id: req.params.id }, include: { allocations: true } });
    if (!invoice) return res.status(404).json({ error: { message: 'Invoice not found' } });
    const allocated = invoice.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
    const remaining = Number(invoice.totalAmount) - allocated;
    if (allocation.allocatedAmount > remaining) {
      return res.status(400).json({ error: { message: 'Allocation exceeds remaining amount' } });
    }

    if (allocation.paymentSourceType === 'CASH') {
      const payment = await prisma.cashPayment.findFirst({ where: { id: allocation.paymentSourceId, deletedAt: null } });
      if (!payment) return res.status(400).json({ error: { message: 'Cash payment not found' } });
    } else {
      const payment = await prisma.officialPayment.findFirst({ where: { id: allocation.paymentSourceId, deletedAt: null } });
      if (!payment) return res.status(400).json({ error: { message: 'Official payment not found' } });
    }

    const created = await prisma.invoicePaymentAllocation.create({ data: { ...allocation, invoiceId: req.params.id } });
    await refreshInvoiceStatus(req.params.id);
    await logAudit('InvoicePaymentAllocation', created.id, 'create', req.user!.id, null, created);
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.get('/:id/line-items', async (req, res, next) => {
  try {
    const lineItems = await prisma.invoiceLineItem.findMany({ where: { invoiceId: req.params.id } });
    res.json(lineItems);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const existing = await prisma.invoice.findUnique({ where: { id: req.params.id } });
    await prisma.invoice.update({ where: { id: req.params.id }, data: { deletedAt: new Date() } });
    await logAudit('Invoice', req.params.id, 'delete', req.user!.id, existing, null);
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', requireWriteAccess, async (req, res, next) => {
  try {
    const { status } = req.body;
    const existing = await prisma.invoice.findUnique({ 
      where: { id: req.params.id },
      include: { allocations: true }
    });
    
    if (!existing) {
      return res.status(404).json({ error: { message: 'Invoice not found' } });
    }

    // If marking as paid, check if payment exists
    if (status === 'paid') {
      const allocated = existing.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
      const remaining = Number(existing.totalAmount) - allocated;
      
      // Only create payment if not fully allocated
      if (remaining > 0) {
        const isCash = Number(existing.taxPercent) === 0;
        
        if (isCash) {
          // Create cash payment
          const cashPayment = await prisma.cashPayment.create({
            data: {
              clientId: existing.clientId,
              amount: remaining,
              date: new Date(),
              currency: 'AED',
              notes: `Auto-generated payment for ${existing.invoiceNumber}`,
              createdByUserId: req.user!.id,
              invoiceId: existing.id,
            }
          });
          
          // Create allocation
          await prisma.invoicePaymentAllocation.create({
            data: {
              invoiceId: existing.id,
              paymentSourceType: 'CASH',
              paymentSourceId: cashPayment.id,
              cashPaymentId: cashPayment.id,
              allocatedAmount: remaining,
            }
          });
          
          await logAudit('CashPayment', cashPayment.id, 'create', req.user!.id, null, cashPayment);
        } else {
          // Create official payment
          const amountBeforeTax = Number(existing.subtotal);
          const taxAmount = Number(existing.taxAmount);
          const officialPayment = await prisma.officialPayment.create({
            data: {
              clientId: existing.clientId,
              invoiceNumber: existing.invoiceNumber,
              amountBeforeTax,
              taxPercent: Number(existing.taxPercent || 0),
              taxAmount,
              totalAmount: remaining,
              paymentMethod: 'bank_transfer',
              date: new Date(),
              notes: `Auto-generated payment for ${existing.invoiceNumber}`,
              createdByUserId: req.user!.id,
              invoiceId: existing.id,
            }
          });
          
          // Create allocation
          await prisma.invoicePaymentAllocation.create({
            data: {
              invoiceId: existing.id,
              paymentSourceType: 'OFFICIAL',
              paymentSourceId: officialPayment.id,
              officialPaymentId: officialPayment.id,
              allocatedAmount: remaining,
            }
          });
          
          await logAudit('OfficialPayment', officialPayment.id, 'create', req.user!.id, null, officialPayment);
        }
      }
    }
    
    const invoice = await prisma.invoice.update({
      where: { id: req.params.id },
      data: { status },
    });
    await logAudit('Invoice', invoice.id, 'update', req.user!.id, existing, invoice);
    res.json(invoice);
  } catch (err) {
    next(err);
  }
});

export default router;
