import { useEffect, useState } from 'react';
import { Card, Table, Group, Button, Modal, TextInput, NumberInput, Text, Select, Radio, Stack } from '@mantine/core';
import dayjs from 'dayjs';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const VendorBillsPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [bills, setBills] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [paymentType, setPaymentType] = useState<string>('official');
  const [form, setForm] = useState({ vendorId: '', billNumber: '', billDate: dayjs().format('YYYY-MM-DD'), dueDate: dayjs().add('30', 'day').format('YYYY-MM-DD'), amount: 0, taxAmount: 0, totalAmount: 0 });

  const load = async () => {
    const [billsRes, vendorsRes] = await Promise.all([
      api.get(`/vendor-bills${toQueryString()}`),
      api.get('/vendors?pageSize=1000'),
    ]);
    setBills(billsRes.data.data);
    setVendors(vendorsRes.data.data);
  };

  useEffect(() => {
    load();
  }, [toQueryString, paymentFilter]);

  const save = async () => {
    try {
      const data = {
        ...form,
        paymentType,
        amount: paymentType === 'official' ? form.totalAmount : form.amount,
      };
      await api.post('/vendor-bills', data);
      notifications.show({ color: 'green', message: 'Bill saved' });
      setOpen(false);
      setForm({ vendorId: '', billNumber: '', billDate: dayjs().format('YYYY-MM-DD'), dueDate: dayjs().add(30, 'day').format('YYYY-MM-DD'), amount: 0, taxAmount: 0, totalAmount: 0 });
      setPaymentType('official');
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  const updateBillStatus = async (billId: string, status: string) => {
    try {
      await api.patch(`/vendor-bills/${billId}/status`, { status });
      notifications.show({ color: 'green', message: 'Status updated' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to update status' });
    }
  };

  const deleteBill = async (billId: string) => {
    if (!confirm('Are you sure you want to delete this bill?')) return;
    try {
      await api.delete(`/vendor-bills/${billId}`);
      notifications.show({ color: 'green', message: 'Bill deleted' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to delete' });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Vendor Bills / Payables</Text>
        <Button onClick={() => setOpen(true)}>New Bill</Button>
      </Group>
      <FilterBar />
      <Card withBorder mt="md">
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Bill #</Table.Th>
              <Table.Th>Vendor</Table.Th>
              <Table.Th>Due</Table.Th>
              <Table.Th>Status</Table.Th>
              <Table.Th>Amount</Table.Th>
              <Table.Th>Remaining</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {bills.map((bill) => (
              <Table.Tr key={bill.id}>
                <Table.Td>{bill.billNumber}</Table.Td>
                <Table.Td>{bill.vendor?.name}</Table.Td>
                <Table.Td>{dayjs(bill.dueDate).format('YYYY-MM-DD')}</Table.Td>
                <Table.Td>
                  <Select
                    value={bill.status}
                    onChange={(val) => updateBillStatus(bill.id, val!)}
                    data={[
                      { value: 'unpaid', label: 'Unpaid' },
                      { value: 'partially_paid', label: 'Partially Paid' },
                      { value: 'paid', label: 'Paid' },
                      { value: 'overdue', label: 'Overdue' },
                    ]}
                    size="xs"
                  />
                </Table.Td>
                <Table.Td>{Number(bill.amount).toLocaleString()}</Table.Td>
                <Table.Td>{Number(bill.remaining).toLocaleString()}</Table.Td>
                <Table.Td>
                  <Button size="xs" variant="light" color="red" onClick={() => deleteBill(bill.id)}>
                    Delete
                  </Button>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>

      <Modal opened={open} onClose={() => setOpen(false)} title="New Vendor Bill" size="lg">
        <Stack>
          <Select
            label="Vendor"
            placeholder="Select vendor"
            data={vendors.map((v) => ({ value: v.id, label: v.name }))}
            value={form.vendorId}
            onChange={(val) => setForm({ ...form, vendorId: val || '' })}
            searchable
          />
          <Radio.Group label="Payment Type" value={paymentType} onChange={setPaymentType}>
            <Group mt="xs">
              <Radio value="cash" label="💵 Cash Payment" />
              <Radio value="official" label="📝 Official/Taxable" />
            </Group>
          </Radio.Group>
          <TextInput label="Bill #" value={form.billNumber} onChange={(e) => setForm({ ...form, billNumber: e.currentTarget.value })} />
          <TextInput label="Bill Date" type="date" value={form.billDate} onChange={(e) => setForm({ ...form, billDate: e.currentTarget.value })} />
          <TextInput label="Due Date" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.currentTarget.value })} />
          {paymentType === 'cash' ? (
            <NumberInput label="Amount" value={form.amount} onChange={(val) => setForm({ ...form, amount: Number(val) })} />
          ) : (
            <>
              <NumberInput
                label="Subtotal (before tax)"
                value={form.amount}
                onChange={(val) => {
                  const subtotal = Number(val);
                  const total = subtotal + form.taxAmount;
                  setForm({ ...form, amount: subtotal, totalAmount: total });
                }}
              />
              <NumberInput
                label="Tax Amount"
                value={form.taxAmount}
                onChange={(val) => {
                  const tax = Number(val);
                  const total = form.amount + tax;
                  setForm({ ...form, taxAmount: tax, totalAmount: total });
                }}
              />
              <NumberInput label="Total Amount (with tax)" value={form.totalAmount} readOnly />
            </>
          )}
          <Button fullWidth onClick={save}>
            Save
          </Button>
        </Stack>
      </Modal>
    </div>
  );
};

export default VendorBillsPage;
