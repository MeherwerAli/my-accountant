import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function check() {
  // Check cash payments
  const cashPayments = await prisma.cashPayment.findMany();
  const cashTotal = cashPayments.reduce((sum, p) => sum + Number(p.amount), 0);
  
  // Check official payments
  const officialPayments = await prisma.officialPayment.findMany();
  const officialTotal = officialPayments.reduce((sum, p) => sum + Number(p.totalAmount), 0);
  
  // Check vendor bills
  const allBills = await prisma.vendorBill.findMany({ where: { deletedAt: null } });
  const cashBills = allBills.filter(b => b.paymentType === 'cash');
  const officialBills = allBills.filter(b => b.paymentType === 'official' || !b.paymentType);
  const paidCashBills = cashBills.filter(b => b.status === 'paid');
  const paidOfficialBills = officialBills.filter(b => b.status === 'paid');
  
  console.log('\n===== CASH FLOW (CASH ONLY) =====');
  console.log(`Cash Inflow: $${cashTotal} (${cashPayments.length} payments)`);
  console.log(`Cash Bills Total: $${cashBills.reduce((s, b) => s + Number(b.amount), 0)} (${cashBills.length} bills)`);
  console.log(`Cash Bills Paid: $${paidCashBills.reduce((s, b) => s + Number(b.amount), 0)} (${paidCashBills.length} bills)`);
  console.log(`Cash Bills Unpaid: $${cashBills.filter(b => b.status !== 'paid').reduce((s, b) => s + Number(b.amount), 0)}`);
  
  console.log('\n===== CASH FLOW (OFFICIAL ONLY) =====');
  console.log(`Official Inflow: $${officialTotal} (${officialPayments.length} payments)`);
  console.log(`Official Bills Total: $${officialBills.reduce((s, b) => s + Number(b.amount), 0)} (${officialBills.length} bills)`);
  console.log(`Official Bills Paid: $${paidOfficialBills.reduce((s, b) => s + Number(b.amount), 0)} (${paidOfficialBills.length} bills)`);
  console.log(`Official Bills Unpaid: $${officialBills.filter(b => b.status !== 'paid').reduce((s, b) => s + Number(b.amount), 0)}`);
  
  console.log('\n===== ALL BILLS DETAILS =====');
  allBills.forEach(b => {
    console.log(`${b.billNumber}: Amount=$${b.amount}, Type=${b.paymentType || 'official'}, Status=${b.status}`);
  });
  
  await prisma.$disconnect();
}

check();
