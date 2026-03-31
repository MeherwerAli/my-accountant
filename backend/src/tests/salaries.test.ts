import { applyAdvancesToDue, ensureDueRecord } from '../routes/salaries';
import { prisma } from '../prisma';

jest.mock('../prisma', () => {
  const salaryPolicy = { findUnique: jest.fn(), create: jest.fn() };
  const salaryDue = { findUnique: jest.fn(), create: jest.fn(), update: jest.fn() };
  const salaryAdvance = { findMany: jest.fn(), update: jest.fn() };
  return { prisma: { salaryPolicy, salaryDue, salaryAdvance } };
});

const mocked = prisma as unknown as {
  salaryPolicy: { findUnique: jest.Mock; create: jest.Mock };
  salaryDue: { findUnique: jest.Mock; create: jest.Mock; update: jest.Mock };
  salaryAdvance: { findMany: jest.Mock; update: jest.Mock };
};

describe('salary helpers', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('creates due record when missing', async () => {
    mocked.salaryPolicy.findUnique.mockResolvedValue({ employeeId: 'emp', baseSalary: 5000 });
    mocked.salaryDue.findUnique.mockResolvedValue(null);
    mocked.salaryDue.create.mockResolvedValue({ id: 'due1', remainingDue: 5000, advancesApplied: 0 });

    const due = await ensureDueRecord('emp', '2024-01');
    expect(due).toEqual({ id: 'due1', remainingDue: 5000, advancesApplied: 0 });
    expect(mocked.salaryDue.create).toHaveBeenCalled();
  });

  it('applies advances FIFO and updates due', async () => {
    mocked.salaryPolicy.findUnique.mockResolvedValue({ employeeId: 'emp', baseSalary: 1000 });
    mocked.salaryPolicy.create.mockResolvedValue({ employeeId: 'emp', baseSalary: 1000 });
    mocked.salaryDue.findUnique.mockResolvedValue({
      id: 'due1',
      employeeId: 'emp',
      yearMonth: '2024-01',
      baseSalary: 1000,
      advancesApplied: 0,
      amountPaid: 0,
      remainingDue: 1000,
    });
    mocked.salaryAdvance.findMany.mockResolvedValue([
      { id: 'adv1', remainingAdvance: 400, date: new Date() },
      { id: 'adv2', remainingAdvance: 300, date: new Date() },
    ]);

    await applyAdvancesToDue('emp', '2024-01');

    expect(mocked.salaryAdvance.update).toHaveBeenCalledTimes(2);
    expect(mocked.salaryDue.update).toHaveBeenCalledWith({
      where: { id: 'due1' },
      data: { advancesApplied: 700, remainingDue: 300 },
    });
  });
});
