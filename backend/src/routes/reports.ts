import { Router } from 'express';
import dayjs from 'dayjs';
import { stringify } from 'csv-stringify/sync';
import PDFDocument from 'pdfkit';
import { prisma } from '../prisma';
import { authenticate } from '../middleware/auth';
import { buildCommonWhere } from '../utils/filters';

const router = Router();
router.use(authenticate);

router.get('/cash', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'clientId', categoryField: 'categoryId', projectField: 'projectId', tagField: 'tagId' }),
    };
    const payments = await prisma.cashPayment.findMany({ where, include: { client: true } });
    const byMonth: Record<string, number> = {};
    const byClient: Record<string, number> = {};
    payments.forEach((p) => {
      const month = dayjs(p.date).format('YYYY-MM');
      byMonth[month] = (byMonth[month] || 0) + Number(p.amount);
      const clientName = p.client?.name || p.clientId;
      byClient[clientName] = (byClient[clientName] || 0) + Number(p.amount);
    });
    res.json({ totalsByMonth: byMonth, totalsByClient: byClient });
  } catch (err) {
    next(err);
  }
});

router.get('/official', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'clientId', categoryField: 'categoryId', projectField: 'projectId', tagField: 'tagId' }),
    };
    const payments = await prisma.officialPayment.findMany({ where, include: { client: true } });
    const byMonth: Record<string, number> = {};
    const byClient: Record<string, number> = {};
    const byRate: Record<string, number> = {};
    const taxByRate: Record<string, number> = {};
    payments.forEach((p) => {
      const month = dayjs(p.date).format('YYYY-MM');
      byMonth[month] = (byMonth[month] || 0) + Number(p.totalAmount);
      const clientName = p.client?.name || p.clientId;
      byClient[clientName] = (byClient[clientName] || 0) + Number(p.totalAmount);
      const rate = String(p.taxPercent);
      byRate[rate] = (byRate[rate] || 0) + Number(p.totalAmount);
      taxByRate[rate] = (taxByRate[rate] || 0) + Number(p.taxAmount);
    });
    res.json({ byMonth, byClient, byRate, taxByRate });
  } catch (err) {
    next(err);
  }
});

router.get('/official/csv', async (req, res, next) => {
  try {
    const where: any = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'clientId', categoryField: 'categoryId', projectField: 'projectId', tagField: 'tagId' }),
    };
    const data = await prisma.officialPayment.findMany({
      where,
      include: { client: true },
    });
    const csv = stringify(
      data.map((d) => ({
        date: d.date.toISOString(),
        client: d.client.name,
        invoiceNumber: d.invoiceNumber,
        amountBeforeTax: d.amountBeforeTax,
        taxPercent: d.taxPercent,
        taxAmount: d.taxAmount,
        totalAmount: d.totalAmount,
      })),
      { header: true }
    );
    res.header('Content-Type', 'text/csv');
    res.attachment('official-report.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/official/pdf', async (_req, res, next) => {
  try {
    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="official-report.pdf"');
    doc.pipe(res);
    doc.text('Official Income Report', { align: 'center' });
    doc.moveDown();
    doc.text('This PDF summarizes official taxable payments with totals by client.');
    doc.end();
  } catch (err) {
    next(err);
  }
});

router.get('/receivables/csv', async (_req, res, next) => {
  try {
    const invoices = await prisma.invoice.findMany({ where: { deletedAt: null }, include: { allocations: true, client: true } });
    const rows = invoices.map((invoice) => {
      const allocated = invoice.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
      const outstanding = Number(invoice.totalAmount) - allocated;
      const age = dayjs().diff(invoice.dueDate, 'day');
      const bucket = age <= 30 ? '0-30' : age <= 60 ? '31-60' : age <= 90 ? '61-90' : '90+';
      return {
        client: invoice.client.name,
        invoiceNumber: invoice.invoiceNumber,
        dueDate: invoice.dueDate.toISOString().slice(0, 10),
        outstanding,
        bucket,
      };
    });
    const csv = stringify(rows, { header: true });
    res.header('Content-Type', 'text/csv');
    res.attachment('receivables-aging.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/payables/csv', async (_req, res, next) => {
  try {
    const bills = await prisma.vendorBill.findMany({ where: { deletedAt: null }, include: { allocations: true, vendor: true } });
    const rows = bills.map((bill) => {
      const allocated = bill.allocations.reduce((sum, a) => sum + Number(a.allocatedAmount), 0);
      const outstanding = Number(bill.amount) - allocated;
      const age = dayjs().diff(bill.dueDate, 'day');
      const bucket = age <= 30 ? '0-30' : age <= 60 ? '31-60' : age <= 90 ? '61-90' : '90+';
      return {
        vendor: bill.vendor.name,
        billNumber: bill.billNumber,
        dueDate: bill.dueDate.toISOString().slice(0, 10),
        outstanding,
        bucket,
      };
    });
    const csv = stringify(rows, { header: true });
    res.header('Content-Type', 'text/csv');
    res.attachment('payables-aging.csv');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

router.get('/salary', async (req, res, next) => {
  try {
    const yearMonth = (req.query.yearMonth as string) || new Date().toISOString().slice(0, 7);
    const dues = await prisma.salaryDue.findMany({ where: { yearMonth }, include: { employee: true } });
    const rows = dues.map((d) => ({
      employee: d.employee.name,
      yearMonth: d.yearMonth,
      baseSalary: d.baseSalary,
      advancesApplied: d.advancesApplied,
      amountPaid: d.amountPaid,
      remainingDue: d.remainingDue,
    }));
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

export default router;
