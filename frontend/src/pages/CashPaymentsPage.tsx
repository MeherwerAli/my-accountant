import { useEffect, useState } from 'react';
import { Card, Table, Group, Button, Modal, TextInput, NumberInput, Text, Badge, Select, ActionIcon } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const CashPaymentsPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [data, setData] = useState<any>({ data: [], totals: {} });
  const [clients, setClients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ clientId: '', amount: 0, date: dayjs().format('YYYY-MM-DD'), notes: '' });

  const load = async () => {
    const res = await api.get(`/cash-payments${toQueryString()}`);
    setData(res.data);
  };

  const loadClients = async () => {
    const res = await api.get('/clients?pageSize=1000');
    setClients(res.data.data);
  };

  useEffect(() => {
    load();
    loadClients();
  }, [toQueryString, paymentFilter]);

  const openModal = (payment?: any) => {
    if (payment) {
      setEditingId(payment.id);
      setForm({
        clientId: payment.clientId,
        amount: payment.amount,
        date: dayjs(payment.date).format('YYYY-MM-DD'),
        notes: payment.notes || '',
      });
    } else {
      setEditingId(null);
      setForm({ clientId: '', amount: 0, date: dayjs().format('YYYY-MM-DD'), notes: '' });
    }
    setOpen(true);
  };

  const savePayment = async () => {
    try {
      if (editingId) {
        await api.put(`/cash-payments/${editingId}`, form);
        notifications.show({ color: 'green', message: 'Cash payment updated' });
      } else {
        await api.post('/cash-payments', form);
        notifications.show({ color: 'green', message: 'Cash payment created' });
      }
      setOpen(false);
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  const deletePayment = async (id: string) => {
    if (!confirm('Are you sure you want to delete this payment?')) return;
    try {
      await api.delete(`/cash-payments/${id}`);
      notifications.show({ color: 'green', message: 'Cash payment deleted' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to delete' });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <div>
          <Text fw={700}>Cash Payments</Text>
          <Text size="sm" color="dimmed">
            Totals apply to current filters.
          </Text>
        </div>
        <Button onClick={() => openModal()}>New Cash Payment</Button>
      </Group>
      <FilterBar />
      <Group mt="md">
        <Badge color="green" variant="light">
          Total: {Number(data.totals?.totalCash || 0).toLocaleString()}
        </Badge>
      </Group>
      <Card mt="md" withBorder shadow="sm">
        <Table striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Date</Table.Th>
              <Table.Th>Client</Table.Th>
              <Table.Th>Amount</Table.Th>
              <Table.Th>Invoice #</Table.Th>
              <Table.Th>Notes</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.data?.map((row: any) => (
              <Table.Tr key={row.id}>
                <Table.Td>{dayjs(row.date).format('YYYY-MM-DD')}</Table.Td>
                <Table.Td>{row.client?.name}</Table.Td>
                <Table.Td>{Number(row.amount).toLocaleString()}</Table.Td>
                <Table.Td>
                  {row.invoiceId ? (
                    <Badge color="gray" size="sm">Linked</Badge>
                  ) : (
                    <Text size="xs" c="dimmed">-</Text>
                  )}
                </Table.Td>
                <Table.Td>{row.notes}</Table.Td>
                <Table.Td>
                  <Group gap="xs">
                    <ActionIcon color="blue" variant="light" onClick={() => openModal(row)}>
                      <IconEdit size={16} />
                    </ActionIcon>
                    <ActionIcon color="red" variant="light" onClick={() => deletePayment(row.id)}>
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>

      <Modal opened={open} onClose={() => setOpen(false)} title={editingId ? "Edit Cash Payment" : "Add Cash Payment"} size="md">
        <Select
          label="Client"
          searchable
          data={clients.map((c) => ({ value: c.id, label: c.name }))}
          value={form.clientId}
          onChange={(val) => setForm({ ...form, clientId: val || '' })}
        />
        <NumberInput label="Amount" value={form.amount} onChange={(val) => setForm({ ...form, amount: Number(val) })} mt="sm" />
        <TextInput label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.currentTarget.value })} mt="sm" />
        <TextInput label="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.currentTarget.value })} mt="sm" />
        <Button fullWidth mt="md" onClick={savePayment}>
          {editingId ? 'Update' : 'Create'}
        </Button>
      </Modal>
    </div>
  );
};

export default CashPaymentsPage;
