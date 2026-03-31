import { useEffect, useState } from 'react';
import { Card, Table, Group, Button, TextInput, NumberInput, Select, SimpleGrid, Text, SegmentedControl } from '@mantine/core';
import { MonthPickerInput } from '@mantine/dates';
import dayjs from 'dayjs';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';
import { usePaymentFilter } from '../context/PaymentFilterContext';

const SalariesPage = () => {
  const [yearMonth, setYearMonth] = useState(dayjs().format('YYYY-MM'));
  const [dues, setDues] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const { paymentFilter } = usePaymentFilter();
  const [payment, setPayment] = useState({ employeeId: '', officialAmount: 0, cashAmount: 0, date: dayjs().format('YYYY-MM-DD'), yearMonthApplied: dayjs().format('YYYY-MM') });
  const [advance, setAdvance] = useState({ employeeId: '', amount: 0, date: dayjs().format('YYYY-MM-DD'), forMonth: dayjs().format('YYYY-MM') });

  const load = async () => {
    const [dueRes, summaryRes, employeesRes] = await Promise.all([
      api.get('/salaries/due', { params: { yearMonth } }),
      api.get('/salaries/dashboard', { params: { yearMonth } }),
      api.get('/employees'),
    ]);
    setDues(dueRes.data);
    setSummary(summaryRes.data);
    setEmployees(employeesRes.data);
  };

  useEffect(() => {
    load();
  }, [yearMonth]);

  const createDue = async (employeeId: string) => {
    await api.post('/salaries/due', { employeeId, yearMonth });
    load();
  };

  const createDuesForAll = async () => {
    try {
      await Promise.all(
        employees.map(emp => api.post('/salaries/due', { employeeId: emp.id, yearMonth }))
      );
      notifications.show({ color: 'green', message: 'Dues created for all employees' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed' });
    }
  };

  const payAllRemainingDues = async () => {
    try {
      const unpaidDues = dues.filter(d => Number(d.remainingDue) > 0);
      if (unpaidDues.length === 0) {
        notifications.show({ color: 'yellow', message: 'No remaining dues to pay' });
        return;
      }
      
      await Promise.all(
        unpaidDues.map(due => 
          api.post('/salaries/payments', {
            employeeId: due.employeeId,
            date: dayjs().format('YYYY-MM-DD'),
            yearMonthApplied: yearMonth,
            amount: Number(due.remainingDue),
            officialAmount: Number(due.remainingDue),
            cashAmount: 0,
          })
        )
      );
      notifications.show({ color: 'green', message: `Paid ${unpaidDues.length} employee(s) successfully` });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed' });
    }
  };

  const savePayment = async () => {
    try {
      const data = {
        ...payment,
        amount: payment.officialAmount + payment.cashAmount,
      };
      await api.post('/salaries/payments', data);
      notifications.show({ color: 'green', message: 'Salary payment recorded' });
      setPayment({ employeeId: '', officialAmount: 0, cashAmount: 0, date: dayjs().format('YYYY-MM-DD'), yearMonthApplied: dayjs().format('YYYY-MM') });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed' });
    }
  };

  const saveAdvance = async () => {
    try {
      await api.post('/salaries/advances', advance);
      notifications.show({ color: 'green', message: 'Advance recorded' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed' });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Salaries & Advances</Text>
        <Group>
          <MonthPickerInput 
            label="Month" 
            placeholder="Pick month"
            value={yearMonth ? dayjs(yearMonth + '-01').toDate() : null}
            onChange={(date) => setYearMonth(date ? dayjs(date).format('YYYY-MM') : dayjs().format('YYYY-MM'))}
            clearable
          />
          <Button onClick={load} mt={22}>
            Refresh
          </Button>
        </Group>
      </Group>

      {paymentFilter === 'all' && (
        <SimpleGrid cols={{ base: 1, md: 3 }} mb="md">
          <Card withBorder style={{ border: '2px solid #ffd43b', background: 'linear-gradient(135deg, #fff9db 0%, #fff3bf 100%)' }}>
            <Text size="xs" c="dark" fw={600} tt="uppercase">
              💵 Cash Paid
            </Text>
            <Text fw={700} size="lg" c="dark">
              ${summary?.totalCashPaid?.toLocaleString() || '0'}
            </Text>
          </Card>
          <Card withBorder style={{ border: '2px solid #74c0fc', background: 'linear-gradient(135deg, #e7f5ff 0%, #d0ebff 100%)' }}>
            <Text size="xs" c="dark" fw={600} tt="uppercase">
              📝 Official Paid
            </Text>
            <Text fw={700} size="lg" c="dark">
              ${summary?.totalOfficialPaid?.toLocaleString() || '0'}
            </Text>
          </Card>
          <Card withBorder style={{ border: '2px solid #a5d8ff', background: 'linear-gradient(135deg, #f1f3f5 0%, #e9ecef 100%)' }}>
            <Text size="xs" c="dark" fw={600} tt="uppercase">
              💰 Total Paid
            </Text>
            <Text fw={700} size="lg" c="dark">
              ${summary?.totalPaid?.toLocaleString() || '0'}
            </Text>
          </Card>
        </SimpleGrid>
      )}
      {paymentFilter === 'cash' && (
        <Card withBorder shadow="xl" p="xl" mb="md" style={{ border: '3px solid #ffd43b', background: 'linear-gradient(135deg, #fff9db 0%, #fff3bf 100%)' }}>
          <Text size="sm" c="dark" fw={600} tt="uppercase" mb="xs">
            💵 Cash Salaries Paid
          </Text>
          <Text fw={700} size="36px" c="dark">
            ${summary?.totalCashPaid?.toLocaleString() || '0'}
          </Text>
        </Card>
      )}
      {paymentFilter === 'official' && (
        <Card withBorder shadow="xl" p="xl" mb="md" style={{ border: '3px solid #74c0fc', background: 'linear-gradient(135deg, #e7f5ff 0%, #d0ebff 100%)' }}>
          <Text size="sm" c="dark" fw={600} tt="uppercase" mb="xs">
            📝 Official Salaries Paid
          </Text>
          <Text fw={700} size="36px" c="dark">
            ${summary?.totalOfficialPaid?.toLocaleString() || '0'}
          </Text>
        </Card>
      )}


      <Card withBorder mb="md">
        <Text fw={600} mb="sm">Record Salary Payment</Text>
        <Group grow>
          <Select
            label="Employee"
            placeholder="Select employee"
            data={employees?.map((e) => ({ value: e.id, label: `${e.name} (ID: ${e.id.slice(0, 8)})` })) || []}
            value={payment.employeeId}
            onChange={(val) => setPayment({ ...payment, employeeId: val || '' })}
            searchable
            clearable
            required
          />
          <NumberInput label="💵 Cash Amount" value={payment.cashAmount} onChange={(val) => setPayment({ ...payment, cashAmount: Number(val) })} />
          <NumberInput label="📝 Official Amount" value={payment.officialAmount} onChange={(val) => setPayment({ ...payment, officialAmount: Number(val) })} />
          <TextInput label="Date" type="date" value={payment.date} onChange={(e) => setPayment({ ...payment, date: e.currentTarget.value })} />
          <MonthPickerInput 
            label="Apply To Month" 
            placeholder="Pick month"
            value={payment.yearMonthApplied ? dayjs(payment.yearMonthApplied + '-01').toDate() : null}
            onChange={(date) => setPayment({ ...payment, yearMonthApplied: date ? dayjs(date).format('YYYY-MM') : dayjs().format('YYYY-MM') })}
            clearable
          />
        </Group>
        <Group justify="space-between" mt="sm">
          <Text size="sm" c="dimmed">Total: ${(payment.cashAmount + payment.officialAmount).toLocaleString()}</Text>
          <Button onClick={savePayment}>
            Pay Salary
          </Button>
        </Group>
      </Card>

      <Card withBorder mb="md">
        <Text fw={600} mb="sm">Record Advance</Text>
        <Group grow>
          <Select
            label="Employee"
            placeholder="Select employee"
            data={employees?.map((e) => ({ value: e.id, label: `${e.name} (ID: ${e.id.slice(0, 8)})` })) || []}
            value={advance.employeeId}
            onChange={(val) => setAdvance({ ...advance, employeeId: val || '' })}
            searchable
            clearable
            required
          />
          <NumberInput label="Advance Amount" value={advance.amount} onChange={(val) => setAdvance({ ...advance, amount: Number(val) })} />
          <TextInput label="Date" type="date" value={advance.date} onChange={(e) => setAdvance({ ...advance, date: e.currentTarget.value })} />
          <TextInput 
            label="Apply From Month" 
            type="month" 
            value={advance.forMonth} 
            onChange={(e) => setAdvance({ ...advance, forMonth: e.currentTarget.value })} 
          />
          <Button mt={22} onClick={saveAdvance}>
            Record Advance
          </Button>
        </Group>
      </Card>

      <Card withBorder>
        <Group justify="space-between" mb="md">
          <div>
            <Text fw={600} size="lg">Salary Dues for {yearMonth}</Text>
            <Text size="sm" c="dimmed">{dues.length} employee(s) • Total Remaining: ${dues.reduce((sum, d) => sum + Number(d.remainingDue), 0).toLocaleString()}</Text>
          </div>
          <Group>
            <Button onClick={createDuesForAll} disabled={employees.length === 0} variant="default">
              Create Dues for All Employees
            </Button>
            <Button 
              onClick={payAllRemainingDues} 
              disabled={dues.length === 0 || dues.every(d => Number(d.remainingDue) === 0)}
              color="green"
            >
              💰 Pay All Remaining Dues
            </Button>
          </Group>
        </Group>

        {dues.length === 0 ? (
          <Card withBorder bg="gray.0" p="xl">
            <Text ta="center" c="dimmed" size="sm">
              No salary dues found for {yearMonth}. Click "Create Dues for All Employees" to generate salary records.
            </Text>
          </Card>
        ) : (
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Employee</Table.Th>
                <Table.Th>Base Salary</Table.Th>
                <Table.Th>💵 Cash Due</Table.Th>
                <Table.Th>📝 Official Due</Table.Th>
                <Table.Th>Advances Applied</Table.Th>
                <Table.Th>Paid</Table.Th>
                <Table.Th style={{ background: '#fff3bf' }}>💰 Remaining Due</Table.Th>
                <Table.Th>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {dues.map((due) => (
                <Table.Tr key={due.id}>
                  <Table.Td fw={500}>{due.employee?.name}</Table.Td>
                  <Table.Td>${Number(due.baseSalary).toLocaleString()}</Table.Td>
                  <Table.Td c="orange">${Number(due.cashAmount || 0).toLocaleString()}</Table.Td>
                  <Table.Td c="blue">${Number(due.officialAmount || 0).toLocaleString()}</Table.Td>
                  <Table.Td c="red">${Number(due.advancesApplied).toLocaleString()}</Table.Td>
                  <Table.Td c="green">${Number(due.amountPaid).toLocaleString()}</Table.Td>
                  <Table.Td fw={700} c="blue" style={{ background: '#fff9db' }}>${Number(due.remainingDue).toLocaleString()}</Table.Td>
                  <Table.Td>
                    <Button size="xs" variant="light" onClick={() => createDue(due.employeeId)}>
                      Recompute
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Card>
    </div>
  );
};

export default SalariesPage;
