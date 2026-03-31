import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticate, requireWriteAccess } from '../middleware/auth';
import { salaryPolicySchema, salaryDueSchema, salaryPaymentSchema, salaryAdvanceSchema } from '../schemas/salarySchemas';
import { logAudit } from '../utils/audit';

const router = Router();
router.use(authenticate);

export const ensureDueRecord = async (employeeId: string, yearMonth: string) => {
  let policy = await prisma.salaryPolicy.findUnique({ where: { employeeId } });
  if (!policy) {
    policy = await prisma.salaryPolicy.create({ data: { employeeId, baseSalary: 0, startDate: new Date(), active: true } });
  }
  let due = await prisma.salaryDue.findUnique({ where: { employeeId_yearMonth: { employeeId, yearMonth } } });
  if (!due) {
    due = await prisma.salaryDue.create({
      data: {
        employeeId,
        yearMonth,
        baseSalary: policy.baseSalary,
        officialAmount: policy.officialSalary || 0,
        cashAmount: policy.cashSalary || 0,
        advancesApplied: 0,
        amountPaid: 0,
        remainingDue: policy.baseSalary,
      },
    });
  }
  return due;
};

export const applyAdvancesToDue = async (employeeId: string, yearMonth: string) => {
  const due = await ensureDueRecord(employeeId, yearMonth);
  let remainingDue = Number(due.remainingDue);
  let advancesApplied = Number(due.advancesApplied);

  const advances = await prisma.salaryAdvance.findMany({
    where: { 
      employeeId, 
      status: 'open',
      OR: [
        { forMonth: null }, // Old advances without forMonth apply immediately
        { forMonth: { lte: yearMonth } } // Only apply if forMonth <= current month
      ]
    },
    orderBy: { date: 'asc' },
  });

  for (const advance of advances) {
    if (remainingDue <= 0) break;
    const available = Number(advance.remainingAdvance);
    if (available <= 0) continue;
    const applied = Math.min(available, remainingDue);
    remainingDue -= applied;
    advancesApplied += applied;
    const newRemainingAdvance = available - applied;
    await prisma.salaryAdvance.update({
      where: { id: advance.id },
      data: { remainingAdvance: newRemainingAdvance, status: newRemainingAdvance === 0 ? 'applied' : 'open' },
    });
  }

  await prisma.salaryDue.update({
    where: { id: due.id },
    data: { advancesApplied, remainingDue },
  });
};

router.get('/salaries/policies', async (_req, res, next) => {
  try {
    const policies = await prisma.salaryPolicy.findMany({ 
      where: { deletedAt: null },
      include: { employee: true } 
    });
    res.json(policies);
  } catch (err) {
    next(err);
  }
});

router.post('/salaries/policies', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = salaryPolicySchema.parse(req.body);
    const policy = await prisma.salaryPolicy.upsert({
      where: { employeeId: parsed.employeeId },
      update: { 
        baseSalary: parsed.baseSalary, 
        officialSalary: parsed.officialSalary ?? 0,
        cashSalary: parsed.cashSalary ?? 0,
        allowances: parsed.allowances ?? 0,
        cashIncentives: parsed.cashIncentives ?? 0,
        startDate: new Date(parsed.startDate), 
        active: parsed.active ?? true,
        deletedAt: null
      },
      create: { 
        employeeId: parsed.employeeId, 
        baseSalary: parsed.baseSalary, 
        officialSalary: parsed.officialSalary ?? 0,
        cashSalary: parsed.cashSalary ?? 0,
        allowances: parsed.allowances ?? 0,
        cashIncentives: parsed.cashIncentives ?? 0,
        startDate: new Date(parsed.startDate), 
        active: parsed.active ?? true 
      },
    });
    await logAudit('SalaryPolicy', policy.id, 'upsert', req.user!.id, null, policy);
    res.status(201).json(policy);
  } catch (err) {
    next(err);
  }
});

router.put('/salaries/policies/:id', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = salaryPolicySchema.parse(req.body);
    const policy = await prisma.salaryPolicy.update({
      where: { id: req.params.id },
      data: { 
        baseSalary: parsed.baseSalary, 
        officialSalary: parsed.officialSalary ?? 0,
        cashSalary: parsed.cashSalary ?? 0,
        allowances: parsed.allowances ?? 0,
        cashIncentives: parsed.cashIncentives ?? 0,
        startDate: new Date(parsed.startDate), 
        active: parsed.active ?? true 
      },
    });
    await logAudit('SalaryPolicy', policy.id, 'update', req.user!.id, null, policy);
    res.json(policy);
  } catch (err) {
    next(err);
  }
});

router.delete('/salaries/policies/:id', requireWriteAccess, async (req, res, next) => {
  try {
    await prisma.salaryPolicy.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.get('/salaries/due', async (req, res, next) => {
  try {
    const yearMonth = (req.query.yearMonth as string) || new Date().toISOString().slice(0, 7);
    const dues = await prisma.salaryDue.findMany({
      where: { yearMonth },
      include: { employee: true },
    });
    res.json(dues);
  } catch (err) {
    next(err);
  }
});

router.post('/salaries/due', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = salaryDueSchema.parse(req.body);
    await ensureDueRecord(parsed.employeeId, parsed.yearMonth);
    await applyAdvancesToDue(parsed.employeeId, parsed.yearMonth);
    const refreshed = await prisma.salaryDue.findUnique({ where: { employeeId_yearMonth: { employeeId: parsed.employeeId, yearMonth: parsed.yearMonth } } });
    res.status(201).json(refreshed);
  } catch (err) {
    next(err);
  }
});

router.post('/salaries/advances', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = salaryAdvanceSchema.parse(req.body);
    const advance = await prisma.salaryAdvance.create({
      data: { ...parsed, date: new Date(parsed.date), remainingAdvance: parsed.amount },
    });
    await logAudit('SalaryAdvance', advance.id, 'create', req.user!.id, null, advance);
    res.status(201).json(advance);
  } catch (err) {
    next(err);
  }
});

router.post('/salaries/payments', requireWriteAccess, async (req, res, next) => {
  try {
    const parsed = salaryPaymentSchema.parse(req.body);
    await applyAdvancesToDue(parsed.employeeId, parsed.yearMonthApplied);
    const due = await ensureDueRecord(parsed.employeeId, parsed.yearMonthApplied);
    const remaining = Number(due.remainingDue);
    if (parsed.amount > remaining) return res.status(400).json({ error: { message: 'Payment exceeds remaining due' } });

    const payment = await prisma.salaryPayment.create({
      data: { ...parsed, date: new Date(parsed.date) },
    });

    await prisma.salaryDue.update({
      where: { id: due.id },
      data: {
        amountPaid: Number(due.amountPaid) + parsed.amount,
        remainingDue: remaining - parsed.amount,
      },
    });

    await logAudit('SalaryPayment', payment.id, 'create', req.user!.id, null, payment);
    res.status(201).json(payment);
  } catch (err) {
    next(err);
  }
});

router.get('/salaries/dashboard', async (req, res, next) => {
  try {
    const yearMonth = (req.query.yearMonth as string) || new Date().toISOString().slice(0, 7);
    const dues = await prisma.salaryDue.findMany({ where: { yearMonth } });
    const advances = await prisma.salaryAdvance.findMany({ where: { status: 'open' } });
    const payments = await prisma.salaryPayment.findMany({ where: { yearMonthApplied: yearMonth } });
    
    const totalDue = dues.reduce((sum, d) => sum + Number(d.baseSalary), 0);
    const totalPaid = dues.reduce((sum, d) => sum + Number(d.amountPaid), 0);
    const totalCashPaid = payments.reduce((sum, p) => sum + Number(p.cashAmount || 0), 0);
    const totalOfficialPaid = payments.reduce((sum, p) => sum + Number(p.officialAmount || 0), 0);
    const totalAdvancesOutstanding = advances.reduce((sum, a) => sum + Number(a.remainingAdvance), 0);
    const totalAdvancesApplied = dues.reduce((sum, d) => sum + Number(d.advancesApplied), 0);
    
    res.json({
      yearMonth,
      totalDue,
      totalPaid,
      totalCashPaid,
      totalOfficialPaid,
      totalRemaining: totalDue - totalPaid - totalAdvancesApplied,
      totalAdvancesOutstanding,
      totalAdvancesApplied,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
