import { useEffect, useState } from 'react';
import { Card, Table, Group, Button, Badge, NumberInput, TextInput, Modal, Text, Select, ActionIcon } from '@mantine/core';
import { IconEdit, IconTrash } from '@tabler/icons-react';
import dayjs from 'dayjs';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const OfficialPaymentsPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [data, setData] = useState<any>({ data: [], totals: {} });
  const [clients, setClients] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ clientId: '', invoiceNumber: '', amountBeforeTax: 0, taxPercent: 5, paymentMethod: 'bank_transfer', date: dayjs().format('YYYY-MM-DD') });

  const load = async () => {
    const res = await api.get(`/official-payments${toQueryString()}`);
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
        invoiceNumber: payment.invoiceNumber,
        amountBeforeTax: payment.amountBeforeTax,
        taxPercent: payment.taxPercent,
        paymentMethod: payment.paymentMethod,
        date: dayjs(payment.date).format('YYYY-MM-DD'),
      });
    } else {
      setEditingId(null);
      setForm({ clientId: '', invoiceNumber: '', amountBeforeTax: 0, taxPercent: 5, paymentMethod: 'bank_transfer', date: dayjs().format('YYYY-MM-DD') });
    }
    setOpen(true);
  };

  const savePayment = async () => {
    try {
      if (editingId) {
        await api.put(`/official-payments/${editingId}`, form);
        notifications.show({ color: 'green', message: 'Official payment updated' });
      } else {
        await api.post('/official-payments', form);
        notifications.show({ color: 'green', message: 'Official payment created' });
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
      await api.delete(`/official-payments/${id}`);
      notifications.show({ color: 'green', message: 'Official payment deleted' });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: 'Failed to delete' });
    }
  };

  const download = (path: string) => {
    window.open(`${import.meta.env.VITE_API_URL}${path}${toQueryString()}`, '_blank');
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <div>
          <Text fw={700}>Official (Taxable) Payments</Text>
          <Text size="sm" color="dimmed">
            Exports respect filters.
          </Text>
        </div>
        <Group>
          <Button variant="default" onClick={() => download('/reports/official/csv')}>
            Export CSV
          </Button>
          <Button variant="default" onClick={() => download('/reports/official/pdf')}>
            Export PDF
          </Button>
          <Button onClick={() => openModal()}>New Official Payment</Button>
        </Group>
      </Group>
      <FilterBar />
      <Group mt="md">
        <Badge color="blue" variant="light">
          Total Official: {Number(data.totals?.totalOfficialIncome || 0).toLocaleString()}
        </Badge>
        <Badge color="grape" variant="light">
          Tax Collected: {Number(data.totals?.taxCollected || 0).toLocaleString()}
        </Badge>
      </Group>
      <Card mt="md" withBorder>
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Date</Table.Th>
              <Table.Th>Client</Table.Th>
              <Table.Th>Invoice #</Table.Th>
              <Table.Th>Amount</Table.Th>
              <Table.Th>Tax</Table.Th>
              <Table.Th>Total</Table.Th>
              <Table.Th>Actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {data.data?.map((row: any) => (
              <Table.Tr key={row.id}>
                <Table.Td>{dayjs(row.date).format('YYYY-MM-DD')}</Table.Td>
                <Table.Td>{row.client?.name}</Table.Td>
                <Table.Td>{row.invoiceNumber}</Table.Td>
                <Table.Td>{Number(row.amountBeforeTax).toLocaleString()}</Table.Td>
                <Table.Td>{Number(row.taxAmount).toLocaleString()}</Table.Td>
                <Table.Td>{Number(row.totalAmount).toLocaleString()}</Table.Td>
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

      <Modal opened={open} onClose={() => setOpen(false)} title={editingId ? "Edit Official Payment" : "Add Official Payment"} size="lg">
        <Select
          label="Client"
          searchable
          data={clients.map((c) => ({ value: c.id, label: c.name }))}
          value={form.clientId}
          onChange={(val) => setForm({ ...form, clientId: val || '' })}
        />
        <TextInput label="Invoice Number" value={form.invoiceNumber} onChange={(e) => setForm({ ...form, invoiceNumber: e.currentTarget.value })} mt="sm" />
        <NumberInput label="Amount before tax" value={form.amountBeforeTax} onChange={(val) => setForm({ ...form, amountBeforeTax: Number(val) })} mt="sm" />
        <NumberInput label="Tax %" value={form.taxPercent} onChange={(val) => setForm({ ...form, taxPercent: Number(val) })} mt="sm" />
        <Select
          label="Payment Method"
          data={[
            { value: 'bank_transfer', label: 'Bank Transfer' },
            { value: 'card', label: 'Card' },
            { value: 'cheque', label: 'Cheque' },
            { value: 'other', label: 'Other' },
          ]}
          value={form.paymentMethod}
          onChange={(val) => setForm({ ...form, paymentMethod: val || 'bank_transfer' })}
          mt="sm"
        />
        <TextInput label="Date" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.currentTarget.value })} mt="sm" />
        <Button fullWidth mt="md" onClick={savePayment}>
          {editingId ? 'Update' : 'Create'}
        </Button>
      </Modal>
    </div>
  );
};

export default OfficialPaymentsPage;
