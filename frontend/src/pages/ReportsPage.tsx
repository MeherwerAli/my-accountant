import { useEffect, useState } from 'react';
import { Card, Button, Group, Text, Table } from '@mantine/core';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const ReportsPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [official, setOfficial] = useState<any>({});

  const load = async () => {
    const res = await api.get(`/reports/official${toQueryString()}`);
    setOfficial(res.data || {});
  };

  useEffect(() => {
    load();
  }, [toQueryString, paymentFilter]);

  const download = (path: string) => window.open(`${import.meta.env.VITE_API_URL}${path}${toQueryString()}`, '_blank');

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Text fw={700}>Reports & Exports</Text>
        <Group>
          <Button variant="default" onClick={() => download('/reports/official/csv')}>
            Official CSV
          </Button>
          <Button variant="default" onClick={() => download('/reports/official/pdf')}>
            Official PDF
          </Button>
          <Button variant="default" onClick={() => download('/reports/receivables/csv')}>
            Receivables Aging CSV
          </Button>
          <Button variant="default" onClick={() => download('/reports/payables/csv')}>
            Payables Aging CSV
          </Button>
        </Group>
      </Group>
      <FilterBar showEmployees />
      <Card withBorder mt="md">
        <Text fw={600} mb="sm">
          Tax by Client / Rate
        </Text>
        <Text size="sm" color="dimmed" mb="xs">Totals by tax rate</Text>
        <Table striped>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Tax %</Table.Th>
              <Table.Th>Total Amount</Table.Th>
              <Table.Th>Tax Collected</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {Object.entries(official.byRate || {}).map(([rate, total]) => (
              <Table.Tr key={rate}>
                <Table.Td>{rate}</Table.Td>
                <Table.Td>{Number(total).toLocaleString()}</Table.Td>
                <Table.Td>{Number((official.taxByRate || {})[rate] || 0).toLocaleString()}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Card>
    </div>
  );
};

export default ReportsPage;
