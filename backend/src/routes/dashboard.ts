import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticate } from '../middleware/auth';
import { buildCommonWhere } from '../utils/filters';

const router = Router();
router.use(authenticate);

router.get('/summary', async (req, res, next) => {
  try {
    const paymentTypeFilter = req.query.paymentType as string | undefined;

    const cashWhere = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'clientId', categoryField: 'categoryId', projectField: 'projectId', tagField: 'tagId' }),
    } as any;
    const officialWhere = {
      deletedAt: null,
      ...buildCommonWhere({ query: req.query, dateField: 'date', partyField: 'clientId', categoryField: 'categoryId', projectField: 'projectId', tagField: 'tagId' }),
    } as any;

    // Fetch all data sources including paid items
    const [
      cashAgg, 
      officialAgg, 
      allInvoices, 
      allBills, 
      salaryPayments, 
      salaryDue
    ] = await Promise.all([
      prisma.cashPayment.aggregate({ where: cashWhere, _sum: { amount: true } }),
      prisma.officialPayment.aggregate({ where: officialWhere, _sum: { totalAmount: true, taxAmount: true } }),
      prisma.invoice.findMany({ where: { deletedAt: null }, include: { allocations: true } }),
      prisma.vendorBill.findMany({ where: { deletedAt: null }, include: { allocations: true } }),
      prisma.salaryPayment.findMany({ where: {} }),
      prisma.salaryDue.findMany(),
    ]);

    // ===== REVENUE ANALYSIS =====
    const cashIncome = Number(cashAgg._sum.amount || 0);
    const officialIncome = Number(officialAgg._sum.totalAmount || 0);
    const taxCollected = Number(officialAgg._sum.taxAmount || 0);
    const totalRevenue = cashIncome + officialIncome;

    // Filter invoices by payment type
    const filteredInvoices = paymentTypeFilter === 'cash' 
      ? allInvoices.filter(inv => inv.taxPercent === 0)
      : paymentTypeFilter === 'official'
      ? allInvoices.filter(inv => inv.taxPercent > 0)
      : allInvoices;

    // Expected Revenue (Unpaid Invoices) - filtered
    const unpaidInvoices = filteredInvoices.filter(inv => inv.status !== 'paid');
    const expectedRevenue = unpaidInvoices.reduce((sum, inv) => {
      const allocated = inv.allocations.reduce((s, a) => s + Number(a.allocatedAmount), 0);
      return sum + (Number(inv.totalAmount) - allocated);
    }, 0);

    // Paid Revenue - filtered
    const paidInvoices = filteredInvoices.filter(inv => inv.status === 'paid');
    const paidRevenue = paidInvoices.reduce((sum, inv) => sum + Number(inv.totalAmount), 0);

    // ===== EXPENSE ANALYSIS =====
    // Filter bills by payment type
    const filteredBills = paymentTypeFilter === 'cash'
      ? allBills.filter(b => b.paymentType === 'cash')
      : paymentTypeFilter === 'official'
      ? allBills.filter(b => b.paymentType === 'official' || !b.paymentType)
      : allBills;

    // All vendor bills (paid and unpaid) - filtered
    const allBillsAmount = filteredBills.reduce((sum, bill) => sum + Number(bill.amount), 0);
    const unpaidBills = filteredBills.filter(bill => bill.status !== 'paid');
    const paidBills = filteredBills.filter(bill => bill.status === 'paid');
    
    const paidBillsAmount = paidBills.reduce((sum, bill) => sum + Number(bill.amount), 0);
    const unpaidBillsAmount = unpaidBills.reduce((sum, bill) => sum + Number(bill.amount), 0);

    // Breakdown by payment type (for display)
    const cashBillsTotal = allBills
      .filter(b => b.paymentType === 'cash')
      .reduce((sum, bill) => sum + Number(bill.amount), 0);
    const officialBillsTotal = allBills
      .filter(b => b.paymentType === 'official' || !b.paymentType)
      .reduce((sum, bill) => sum + Number(bill.amount), 0);

    // Salary expenses - filter by payment type
    const cashSalaries = paymentTypeFilter === 'official' ? 0 : salaryPayments.reduce((sum, p) => sum + Number(p.cashAmount || 0), 0);
    const officialSalaries = paymentTypeFilter === 'cash' ? 0 : salaryPayments.reduce((sum, p) => sum + Number(p.officialAmount || 0), 0);
    const totalSalaryExpense = cashSalaries + officialSalaries;

    const totalCashExpenses = cashBillsTotal + salaryPayments.reduce((sum, p) => sum + Number(p.cashAmount || 0), 0);
    const totalOfficialExpenses = officialBillsTotal + salaryPayments.reduce((sum, p) => sum + Number(p.officialAmount || 0), 0);
    const totalExpenses = allBillsAmount + totalSalaryExpense;

    // ===== CASH FLOW ANALYSIS =====
    // Filter inflow based on payment type
    const totalInflow = paymentTypeFilter === 'cash' 
      ? cashIncome 
      : paymentTypeFilter === 'official'
      ? officialIncome
      : cashIncome + officialIncome;
    
    const totalOutflow = paidBillsAmount + totalSalaryExpense; // Actual payments made
    const netCashFlow = totalInflow - totalOutflow;

    // ===== PAYABLES & RECEIVABLES (filtered) =====
    const receivables = unpaidInvoices.reduce((sum, inv) => {
      const allocated = inv.allocations.reduce((s, a) => s + Number(a.allocatedAmount), 0);
      return sum + (Number(inv.totalAmount) - allocated);
    }, 0);

    const payables = unpaidBills.reduce((sum, bill) => {
      const allocated = bill.allocations.reduce((s, a) => s + Number(a.allocatedAmount), 0);
      return sum + (Number(bill.amount) - allocated);
    }, 0);

    // ===== SALARY ANALYSIS =====
    const salariesSummary = salaryDue.reduce(
      (acc, due) => {
        acc.totalDue += Number(due.baseSalary);
        acc.totalPaid += Number(due.amountPaid);
        acc.totalAdvancesApplied += Number(due.advancesApplied);
        return acc;
      },
      { totalDue: 0, totalPaid: 0, totalAdvancesApplied: 0 }
    );
    const salaryOutstanding = salariesSummary.totalDue - salariesSummary.totalPaid - salariesSummary.totalAdvancesApplied;

    // ===== FILTERED TOTALS (based on payment type) =====
    let filteredIncome, filteredExpenses, filteredNetProfit;
    
    if (paymentTypeFilter === 'cash') {
      filteredIncome = cashIncome;
      filteredExpenses = totalCashExpenses;
      filteredNetProfit = filteredIncome - filteredExpenses;
    } else if (paymentTypeFilter === 'official') {
      filteredIncome = officialIncome;
      filteredExpenses = totalOfficialExpenses;
      filteredNetProfit = filteredIncome - filteredExpenses;
    } else {
      filteredIncome = totalRevenue;
      filteredExpenses = totalCashExpenses + totalOfficialExpenses;
      filteredNetProfit = filteredIncome - filteredExpenses;
    }

    res.json({
      // Main totals (filtered)
      totals: {
        totalIncome: filteredIncome,
        totalExpenses: filteredExpenses,
        netProfit: filteredNetProfit,
        taxCollected: paymentTypeFilter === 'cash' ? 0 : taxCollected,
      },
      
      // Revenue breakdown (filtered)
      revenue: {
        total: paymentTypeFilter === 'cash' ? cashIncome : paymentTypeFilter === 'official' ? officialIncome : totalRevenue,
        cash: paymentTypeFilter === 'official' ? 0 : cashIncome,
        official: paymentTypeFilter === 'cash' ? 0 : officialIncome,
        paid: paidRevenue,
        expected: expectedRevenue,
      },
      
      // Expense breakdown (filtered)
      expenses: {
        total: filteredExpenses,
        cash: paymentTypeFilter === 'official' ? 0 : totalCashExpenses,
        official: paymentTypeFilter === 'cash' ? 0 : totalOfficialExpenses,
        bills: allBillsAmount,
        paidBills: paidBillsAmount,
        unpaidBills: unpaidBillsAmount,
        salaries: totalSalaryExpense,
      },
      
      // Cash flow (filtered)
      cashFlow: {
        inflow: totalInflow,
        outflow: totalOutflow,
        net: netCashFlow,
      },
      
      // AR/AP (filtered)
      receivables: {
        total: receivables,
        count: unpaidInvoices.length,
      },
      payables: {
        total: payables,
        count: unpaidBills.length,
      },
      
      // Salaries
      salaries: {
        due: salariesSummary.totalDue,
        paid: salariesSummary.totalPaid,
        outstanding: salaryOutstanding,
        advancesApplied: salariesSummary.totalAdvancesApplied,
      },
      
      // Overall financial position
      position: {
        totalAssets: receivables + netCashFlow,
        totalLiabilities: payables + salaryOutstanding,
        netWorth: (receivables + netCashFlow) - (payables + salaryOutstanding),
      },
      
      // Legacy fields for backward compatibility
      cash: cashIncome,
      official: officialIncome,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
