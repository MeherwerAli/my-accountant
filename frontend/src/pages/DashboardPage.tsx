import { useEffect, useState } from 'react';
import { SimpleGrid, Card, Text, Group, SegmentedControl, Badge, Stack, Divider, Progress, Title } from '@mantine/core';
import { IconTrendingUp, IconTrendingDown, IconCash, IconReceipt, IconWallet, IconChartBar } from '@tabler/icons-react';
import { api } from '../api/client';
import { FilterBar } from '../components/FilterBar';
import { useFilters } from '../hooks/useFilters';

const DashboardPage = () => {
  const { toQueryString, paymentFilter } = useFilters();
  const [summary, setSummary] = useState<any>(null);

  useEffect(() => {
    const load = async () => {
      const res = await api.get(`/dashboard/summary${toQueryString()}`);
      setSummary(res.data);
    };
    load();
  }, [toQueryString, paymentFilter]);

  const formatCurrency = (val: number | undefined) => 
    val?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00';

  return (
    <div>
      <Group justify="space-between" mb="md">
        <div>
          <Title order={2} style={{ color: '#667eea' }}>Financial Dashboard</Title>
          <Text size="sm" c="dimmed">Real-time financial overview and analytics</Text>
        </div>
      </Group>
      
      <FilterBar showEmployees />

      {/* Key Performance Indicators */}
      <SimpleGrid cols={{ base: 1, sm: 2, lg: 4 }} mb="xl" mt="lg">
        <Card shadow="md" p="lg" radius="lg" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <Group justify="space-between" mb="xs">
            <Text size="xs" opacity={0.9} tt="uppercase" fw={600}>Total Revenue</Text>
            <IconTrendingUp size={20} />
          </Group>
          <Text fw={700} size="32px" mb="xs">
            ${formatCurrency(summary?.totals?.totalIncome)}
          </Text>
          <Text size="xs" opacity={0.8}>
            Actual income received
          </Text>
        </Card>

        <Card shadow="md" p="lg" radius="lg" style={{ background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)', color: 'white' }}>
          <Group justify="space-between" mb="xs">
            <Text size="xs" opacity={0.9} tt="uppercase" fw={600}>Total Expenses</Text>
            <IconTrendingDown size={20} />
          </Group>
          <Text fw={700} size="32px" mb="xs">
            ${formatCurrency(summary?.totals?.totalExpenses)}
          </Text>
          <Text size="xs" opacity={0.8}>
            Bills + Salaries (all status)
          </Text>
        </Card>

        <Card shadow="md" p="lg" radius="lg" style={{ background: 'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)', color: 'white' }}>
          <Group justify="space-between" mb="xs">
            <Text size="xs" opacity={0.9} tt="uppercase" fw={600}>Net Profit</Text>
            <IconChartBar size={20} />
          </Group>
          <Text fw={700} size="32px" mb="xs">
            ${formatCurrency(summary?.totals?.netProfit)}
          </Text>
          <Text size="xs" opacity={0.8}>
            {summary?.totals?.netProfit >= 0 ? '🎉 Profitable' : '⚠️ Loss'}
          </Text>
        </Card>

        <Card shadow="md" p="lg" radius="lg" style={{ background: 'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)', color: 'white' }}>
          <Group justify="space-between" mb="xs">
            <Text size="xs" opacity={0.9} tt="uppercase" fw={600}>Tax Collected</Text>
            <IconReceipt size={20} />
          </Group>
          <Text fw={700} size="32px" mb="xs">
            ${formatCurrency(summary?.totals?.taxCollected)}
          </Text>
          <Text size="xs" opacity={0.8}>
            From official payments
          </Text>
        </Card>
      </SimpleGrid>

      {/* Cash Flow Analysis */}
      <Title order={3} mb="md" style={{ color: '#667eea' }}>💰 Cash Flow Analysis</Title>
      <SimpleGrid cols={{ base: 1, md: 3 }} mb="xl">
        <Card withBorder shadow="sm" p="lg">
          <Group justify="space-between" mb="xs">
            <Text size="sm" fw={600} c="dimmed">CASH INFLOW</Text>
            <IconCash size={20} color="#40c057" />
          </Group>
          <Text fw={700} size="28px" c="green">
            ${formatCurrency(summary?.cashFlow?.inflow)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Payments received from clients
          </Text>
        </Card>

        <Card withBorder shadow="sm" p="lg">
          <Group justify="space-between" mb="xs">
            <Text size="sm" fw={600} c="dimmed">CASH OUTFLOW</Text>
            <IconWallet size={20} color="#fa5252" />
          </Group>
          <Text fw={700} size="28px" c="red">
            ${formatCurrency(summary?.cashFlow?.outflow)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Paid bills + salaries
          </Text>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ background: summary?.cashFlow?.net >= 0 ? '#f0fdf4' : '#fef2f2' }}>
          <Group justify="space-between" mb="xs">
            <Text size="sm" fw={600} c="dimmed">NET CASH FLOW</Text>
            {summary?.cashFlow?.net >= 0 ? <IconTrendingUp size={20} color="#40c057" /> : <IconTrendingDown size={20} color="#fa5252" />}
          </Group>
          <Text fw={700} size="28px" c={summary?.cashFlow?.net >= 0 ? 'green' : 'red'}>
            ${formatCurrency(summary?.cashFlow?.net)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Net cash position
          </Text>
        </Card>
      </SimpleGrid>

      {/* Revenue & Expense Breakdown */}
      <SimpleGrid cols={{ base: 1, md: 2 }} mb="xl">
        {/* Revenue Details */}
        <Card withBorder shadow="sm" p="lg">
          <Title order={4} mb="md">📊 Revenue Breakdown</Title>
          <Stack gap="md">
            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500}>Total Revenue (Received)</Text>
                <Text size="sm" fw={700} c="blue">${formatCurrency(summary?.revenue?.total)}</Text>
              </Group>
              <Progress value={100} color="blue" size="sm" />
            </div>
            
            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" c="dimmed">💵 Cash Payments</Text>
                <Text size="sm" fw={600}>${formatCurrency(summary?.revenue?.cash)}</Text>
              </Group>
              <Progress 
                value={summary?.revenue?.total > 0 ? (summary?.revenue?.cash / summary?.revenue?.total) * 100 : 0} 
                color="yellow" 
                size="sm" 
              />
            </div>

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" c="dimmed">📝 Official Payments</Text>
                <Text size="sm" fw={600}>${formatCurrency(summary?.revenue?.official)}</Text>
              </Group>
              <Progress 
                value={summary?.revenue?.total > 0 ? (summary?.revenue?.official / summary?.revenue?.total) * 100 : 0} 
                color="cyan" 
                size="sm" 
              />
            </div>

            <Divider />

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500} c="green">✅ Paid Revenue</Text>
                <Text size="sm" fw={700} c="green">${formatCurrency(summary?.revenue?.paid)}</Text>
              </Group>
            </div>

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500} c="orange">⏳ Expected Revenue</Text>
                <Text size="sm" fw={700} c="orange">${formatCurrency(summary?.revenue?.expected)}</Text>
              </Group>
              <Text size="xs" c="dimmed">Unpaid invoices (receivables)</Text>
            </div>
          </Stack>
        </Card>

        {/* Expense Details */}
        <Card withBorder shadow="sm" p="lg">
          <Title order={4} mb="md">💸 Expense Breakdown</Title>
          <Stack gap="md">
            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500}>Total Expenses</Text>
                <Text size="sm" fw={700} c="red">${formatCurrency(summary?.expenses?.total)}</Text>
              </Group>
              <Progress value={100} color="red" size="sm" />
            </div>

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" c="dimmed">🏢 Vendor Bills (All)</Text>
                <Text size="sm" fw={600}>${formatCurrency(summary?.expenses?.bills)}</Text>
              </Group>
              <Progress 
                value={summary?.expenses?.total > 0 ? (summary?.expenses?.bills / summary?.expenses?.total) * 100 : 0} 
                color="pink" 
                size="sm" 
              />
            </div>

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" c="dimmed">👥 Salaries</Text>
                <Text size="sm" fw={600}>${formatCurrency(summary?.expenses?.salaries)}</Text>
              </Group>
              <Progress 
                value={summary?.expenses?.total > 0 ? (summary?.expenses?.salaries / summary?.expenses?.total) * 100 : 0} 
                color="grape" 
                size="sm" 
              />
            </div>

            <Divider />

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500} c="green">✅ Paid Bills</Text>
                <Text size="sm" fw={700} c="green">${formatCurrency(summary?.expenses?.paidBills)}</Text>
              </Group>
            </div>

            <div>
              <Group justify="space-between" mb="xs">
                <Text size="sm" fw={500} c="orange">⏳ Unpaid Bills</Text>
                <Text size="sm" fw={700} c="orange">${formatCurrency(summary?.expenses?.unpaidBills)}</Text>
              </Group>
              <Text size="xs" c="dimmed">Outstanding payables</Text>
            </div>
          </Stack>
        </Card>
      </SimpleGrid>

      {/* Receivables & Payables */}
      <Title order={3} mb="md" style={{ color: '#667eea' }}>📋 Accounts Receivable & Payable</Title>
      <SimpleGrid cols={{ base: 1, md: 2, lg: 4 }} mb="xl">
        <Card withBorder shadow="sm" p="lg" style={{ borderLeft: '4px solid #40c057' }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600} mb="xs">
            Accounts Receivable
          </Text>
          <Text fw={700} size="24px" c="green" mb="xs">
            ${formatCurrency(summary?.receivables?.total)}
          </Text>
          <Badge color="green" variant="light" size="sm">
            {summary?.receivables?.count || 0} unpaid invoice(s)
          </Badge>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ borderLeft: '4px solid #fa5252' }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600} mb="xs">
            Accounts Payable
          </Text>
          <Text fw={700} size="24px" c="red" mb="xs">
            ${formatCurrency(summary?.payables?.total)}
          </Text>
          <Badge color="red" variant="light" size="sm">
            {summary?.payables?.count || 0} unpaid bill(s)
          </Badge>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ borderLeft: '4px solid #7950f2' }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600} mb="xs">
            Salary Outstanding
          </Text>
          <Text fw={700} size="24px" c="violet" mb="xs">
            ${formatCurrency(summary?.salaries?.outstanding)}
          </Text>
          <Text size="xs" c="dimmed">
            Unpaid salaries due
          </Text>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ borderLeft: '4px solid #228be6' }}>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600} mb="xs">
            Total Outstanding
          </Text>
          <Text fw={700} size="24px" c="blue" mb="xs">
            ${formatCurrency((summary?.payables?.total || 0) + (summary?.salaries?.outstanding || 0))}
          </Text>
          <Text size="xs" c="dimmed">
            All dues combined
          </Text>
        </Card>
      </SimpleGrid>

      {/* Financial Position */}
      <Title order={3} mb="md" style={{ color: '#667eea' }}>💼 Financial Position</Title>
      <SimpleGrid cols={{ base: 1, md: 3 }} mb="xl">
        <Card withBorder shadow="sm" p="lg" style={{ background: 'linear-gradient(135deg, #e7f5ff 0%, #d0ebff 100%)' }}>
          <Text size="xs" c="dark" tt="uppercase" fw={600} mb="xs">
            Total Assets
          </Text>
          <Text fw={700} size="28px" c="blue">
            ${formatCurrency(summary?.position?.totalAssets)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Receivables + Net Cash
          </Text>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ background: 'linear-gradient(135deg, #ffe9e9 0%, #ffd6d6 100%)' }}>
          <Text size="xs" c="dark" tt="uppercase" fw={600} mb="xs">
            Total Liabilities
          </Text>
          <Text fw={700} size="28px" c="red">
            ${formatCurrency(summary?.position?.totalLiabilities)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Payables + Salary Dues
          </Text>
        </Card>

        <Card withBorder shadow="sm" p="lg" style={{ 
          background: summary?.position?.netWorth >= 0 
            ? 'linear-gradient(135deg, #d3f9d8 0%, #b2f2bb 100%)' 
            : 'linear-gradient(135deg, #fff5f5 0%, #ffe3e3 100%)'
        }}>
          <Text size="xs" c="dark" tt="uppercase" fw={600} mb="xs">
            Net Worth
          </Text>
          <Text fw={700} size="28px" c={summary?.position?.netWorth >= 0 ? 'green' : 'red'}>
            ${formatCurrency(summary?.position?.netWorth)}
          </Text>
          <Text size="xs" c="dimmed" mt="xs">
            Assets - Liabilities
          </Text>
        </Card>
      </SimpleGrid>
    </div>
  );
};

export default DashboardPage;
