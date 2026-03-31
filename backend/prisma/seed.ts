import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

const main = async () => {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'ChangeMe123!';

  const existing = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    await prisma.user.create({
      data: { email: adminEmail, passwordHash, role: Role.ADMIN, name: 'Admin' },
    });
  }

  const [clientA, clientB] = await prisma.$transaction([
    prisma.client.upsert({ where: { id: '00000000-0000-0000-0000-000000000001' }, update: {}, create: { id: '00000000-0000-0000-0000-000000000001', name: 'Acme Corp', email: 'finance@acme.test' } }),
    prisma.client.upsert({ where: { id: '00000000-0000-0000-0000-000000000002' }, update: {}, create: { id: '00000000-0000-0000-0000-000000000002', name: 'Globex', email: 'billing@globex.test' } }),
  ]);

  const vendor = await prisma.vendor.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: { id: '00000000-0000-0000-0000-000000000010', name: 'Office Supplies LLC', email: 'payables@office.test' },
  });

  const employee = await prisma.employee.upsert({
    where: { id: '00000000-0000-0000-0000-000000000020' },
    update: {},
    create: { id: '00000000-0000-0000-0000-000000000020', name: 'Jane Accountant', email: 'jane@company.test', startDate: new Date() },
  });

  await prisma.salaryPolicy.upsert({
    where: { employeeId: employee.id },
    update: { baseSalary: 8000, startDate: new Date() },
    create: { employeeId: employee.id, baseSalary: 8000, startDate: new Date() },
  });

  // Create sample invoices first with line items
  const invoice1 = await prisma.invoice.create({
    data: {
      id: '00000000-0000-0000-0000-000000000100',
      clientId: clientA.id,
      invoiceNumber: 'INV-CASH-001',
      invoiceDate: new Date(),
      dueDate: new Date(),
      status: 'paid',
      subtotal: 5000,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount: 5000,
      notes: 'Cash invoice',
      lineItems: {
        create: [
          { description: 'Cash Service', qty: 1, rate: 5000, lineTotal: 5000 }
        ]
      }
    },
  });

  const invoice2 = await prisma.invoice.create({
    data: {
      id: '00000000-0000-0000-0000-000000000101',
      clientId: clientB.id,
      invoiceNumber: 'INV-CASH-002',
      invoiceDate: new Date(),
      dueDate: new Date(),
      status: 'paid',
      subtotal: 3200,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount: 3200,
      notes: 'Cash invoice',
      lineItems: {
        create: [
          { description: 'Cash Service', qty: 1, rate: 3200, lineTotal: 3200 }
        ]
      }
    },
  });

  const invoice3 = await prisma.invoice.create({
    data: {
      id: '00000000-0000-0000-0000-000000000102',
      clientId: clientA.id,
      invoiceNumber: 'INV-1001',
      invoiceDate: new Date(),
      dueDate: new Date(),
      status: 'paid',
      subtotal: 10000,
      taxPercent: 5,
      taxAmount: 500,
      totalAmount: 10500,
      notes: 'Official invoice',
      lineItems: {
        create: [
          { description: 'Official Service', qty: 1, rate: 10000, lineTotal: 10000 }
        ]
      }
    },
  });

  // Add some unpaid invoices for AR testing
  await prisma.invoice.create({
    data: {
      id: '00000000-0000-0000-0000-000000000103',
      clientId: clientA.id,
      invoiceNumber: 'INV-CASH-003',
      invoiceDate: new Date(),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      status: 'sent',
      subtotal: 2000,
      taxPercent: 0,
      taxAmount: 0,
      totalAmount: 2000,
      notes: 'Unpaid cash invoice',
      lineItems: {
        create: [
          { description: 'Pending Cash Service', qty: 1, rate: 2000, lineTotal: 2000 }
        ]
      }
    },
  });

  await prisma.invoice.create({
    data: {
      id: '00000000-0000-0000-0000-000000000104',
      clientId: clientB.id,
      invoiceNumber: 'INV-OFF-002',
      invoiceDate: new Date(),
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days from now
      status: 'sent',
      subtotal: 5000,
      taxPercent: 5,
      taxAmount: 250,
      totalAmount: 5250,
      notes: 'Unpaid official invoice',
      lineItems: {
        create: [
          { description: 'Pending Official Service', qty: 1, rate: 5000, lineTotal: 5000 }
        ]
      }
    },
  });

  // Create cash payments and allocations
  const cashPayment1 = await prisma.cashPayment.create({
    data: { 
      id: '00000000-0000-0000-0000-000000000200',
      clientId: clientA.id, 
      amount: 5000, 
      currency: 'AED', 
      date: new Date(), 
      createdByUserId: (await prisma.user.findFirst({ where: { email: adminEmail } }))!.id, 
      invoiceId: invoice1.id 
    }
  });

  const cashPayment2 = await prisma.cashPayment.create({
    data: { 
      id: '00000000-0000-0000-0000-000000000201',
      clientId: clientB.id, 
      amount: 3200, 
      currency: 'AED', 
      date: new Date(), 
      createdByUserId: (await prisma.user.findFirst({ where: { email: adminEmail } }))!.id, 
      invoiceId: invoice2.id 
    }
  });

  // Create official payment and allocation
  const officialPayment1 = await prisma.officialPayment.create({
    data: {
      id: '00000000-0000-0000-0000-000000000300',
      clientId: clientA.id,
      invoiceNumber: 'INV-1001',
      amountBeforeTax: 10000,
      taxPercent: 5,
      taxAmount: 500,
      totalAmount: 10500,
      paymentMethod: 'bank_transfer',
      date: new Date(),
      createdByUserId: (await prisma.user.findFirst({ where: { email: adminEmail } }))!.id,
      invoiceId: invoice3.id,
    }
  });

  // Create payment allocations to link payments to invoices
  await prisma.invoicePaymentAllocation.createMany({
    data: [
      {
        invoiceId: invoice1.id,
        paymentSourceType: 'CASH',
        paymentSourceId: cashPayment1.id,
        cashPaymentId: cashPayment1.id,
        allocatedAmount: 5000,
      },
      {
        invoiceId: invoice2.id,
        paymentSourceType: 'CASH',
        paymentSourceId: cashPayment2.id,
        cashPaymentId: cashPayment2.id,
        allocatedAmount: 3200,
      },
      {
        invoiceId: invoice3.id,
        paymentSourceType: 'OFFICIAL',
        paymentSourceId: officialPayment1.id,
        officialPaymentId: officialPayment1.id,
        allocatedAmount: 10500,
      },
    ],
    skipDuplicates: true,
  });

  const existingBill = await prisma.vendorBill.findFirst({
    where: { vendorId: vendor.id, billNumber: 'BILL-001' },
  });

  if (!existingBill) {
    await prisma.vendorBill.create({
      data: {
        vendorId: vendor.id,
        billNumber: 'BILL-001',
        billDate: new Date(),
        dueDate: new Date(),
        amount: 2000,
      },
    });
  }

  const existingAdvance = await prisma.salaryAdvance.findFirst({
    where: { employeeId: employee.id },
  });

  if (!existingAdvance) {
    await prisma.salaryAdvance.create({
      data: { employeeId: employee.id, date: new Date(), amount: 1000, remainingAdvance: 1000, status: 'open' },
    });
  }

  // Seed categories
  await prisma.category.createMany({
    data: [
      { name: 'Consulting Services' },
      { name: 'Software Development' },
      { name: 'Marketing' },
      { name: 'Office Expenses' },
      { name: 'Travel' },
      { name: 'Utilities' },
      { name: 'Training' },
    ],
    skipDuplicates: true,
  });

  // Seed projects
  await prisma.project.createMany({
    data: [
      { name: 'Project Alpha' },
      { name: 'Project Beta' },
      { name: 'Internal Operations' },
    ],
    skipDuplicates: true,
  });

  // Seed tags
  await prisma.tag.createMany({
    data: [
      { name: 'Urgent' },
      { name: 'Recurring' },
      { name: 'One-time' },
    ],
    skipDuplicates: true,
  });

  // Seed invoice sample
  const existingInvoice = await prisma.invoice.findFirst({
    where: { clientId: clientA.id, invoiceNumber: 'INV-PORTAL-1' },
  });

  if (!existingInvoice) {
    await prisma.invoice.create({
      data: {
        clientId: clientA.id,
        invoiceNumber: 'INV-PORTAL-1',
        invoiceDate: new Date(),
        dueDate: new Date(),
        status: 'sent',
        subtotal: 7000,
        taxPercent: 5,
        taxAmount: 350,
        totalAmount: 7350,
        lineItems: { create: [{ description: 'Consulting', qty: 1, rate: 7000, lineTotal: 7000 }] },
      },
    });
  }

  console.log('Seeding completed successfully!');
};

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
