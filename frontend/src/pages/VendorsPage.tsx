import { useEffect, useState } from 'react';
import { Card, Table, TextInput, NumberInput, Button, Group, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { api } from '../api/client';

const VendorsPage = () => {
  const [vendors, setVendors] = useState<any[]>([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', openingBalance: 0 });

  const load = async () => {
    const res = await api.get('/vendors');
    setVendors(res.data.data);
  };

  useEffect(() => {
    load();
  }, []);

  const save = async () => {
    try {
      const data = {
        name: form.name,
        email: form.email || undefined,
        phone: form.phone || undefined,
        openingBalance: form.openingBalance,
      };
      await api.post('/vendors', data);
      notifications.show({ color: 'green', message: 'Vendor saved' });
      setForm({ name: '', email: '', phone: '', openingBalance: 0 });
      load();
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Failed to save' });
    }
  };

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Vendors</Text>
      </Group>
      <Card withBorder mb="md">
        <Group grow>
          <TextInput label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.currentTarget.value })} />
          <TextInput label="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.currentTarget.value })} />
          <TextInput label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.currentTarget.value })} />
          <NumberInput label="Opening Balance" value={form.openingBalance} onChange={(val) => setForm({ ...form, openingBalance: Number(val) })} />
          <Button mt={22} onClick={save}>
            Add
          </Button>
        </Group>
      </Card>
      <Card withBorder>
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Email</Table.Th>
              <Table.Th>Opening Balance</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {vendors.map((c) => (
              <Table.Tr key={c.id}>
                <Table.Td>{c.name}</Table.Td>
                <Table.Td>{c.email}</Table.Td>
                <Table.Td>{Number(c.openingBalance || 0).toLocaleString()}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
    </div>
  );
};

export default VendorsPage;
