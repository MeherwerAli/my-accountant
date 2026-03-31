import { AppShell, Group, Text, Button, ScrollArea, UnstyledButton, Box, Badge, SegmentedControl } from '@mantine/core';
import { NavLink as RouterNavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePaymentFilter } from '../context/PaymentFilterContext';

const links = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/cash-payments', label: 'Cash Payments', icon: '💵' },
  { to: '/official-payments', label: 'Official Payments', icon: '📝' },
  { to: '/invoices', label: 'Invoices', icon: '🧾' },
  { to: '/clients', label: 'Clients', icon: '👥' },
  { to: '/vendors', label: 'Vendors', icon: '🏢' },
  { to: '/employees', label: 'Employees', icon: '👤' },
  { to: '/vendor-bills', label: 'Vendor Bills', icon: '📄' },
  { to: '/salaries', label: 'Salaries', icon: '💰' },
  { to: '/reports', label: 'Reports', icon: '📈' },
  { to: '/settings', label: 'Settings', icon: '⚙️' },
];

export const Layout = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const { paymentFilter, setPaymentFilter } = usePaymentFilter();

  return (
    <AppShell
      navbar={{ width: 260, breakpoint: 'sm' }}
      padding="xl"
      header={{ height: 70 }}
      styles={{
        main: {
          background: '#f8f9fa',
        },
      }}
    >
      <AppShell.Header style={{ borderBottom: '1px solid #e9ecef', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
        <Group px="xl" justify="space-between" h="100%">
          <Group>
            <Text size="xl" fw={700} style={{ color: 'white' }}>💼</Text>
            <Box>
              <Text size="lg" fw={700} style={{ color: 'white' }}>MyAccountant</Text>
              <Text size="xs" style={{ color: 'rgba(255,255,255,0.8)' }}>Financial Management System</Text>
            </Box>
          </Group>
          <Group>
            <Box style={{ textAlign: 'right' }}>
              <Text size="sm" fw={500} style={{ color: 'white' }}>
                {user?.name || user?.email}
              </Text>
              <Badge size="xs" variant="light" color="yellow" style={{ textTransform: 'uppercase' }}>
                {user?.role}
              </Badge>
            </Box>
            <Button size="sm" variant="white" color="dark" onClick={logout}>
              Logout
            </Button>
          </Group>
        </Group>
      </AppShell.Header>
      <AppShell.Navbar p="md" style={{ background: 'white', borderRight: '1px solid #e9ecef' }}>
        <AppShell.Section mb="md" p="sm" style={{ borderBottom: '1px solid #e9ecef' }}>
          <Text size="xs" fw={600} c="dimmed" mb="xs">PAYMENT FILTER</Text>
          <SegmentedControl
            fullWidth
            size="xs"
            value={paymentFilter}
            onChange={(val) => setPaymentFilter(val as 'all' | 'cash' | 'official')}
            data={[
              { label: '💎 All', value: 'all' },
              { label: '💵 Cash', value: 'cash' },
              { label: '📝 Official', value: 'official' },
            ]}
          />
        </AppShell.Section>
        <AppShell.Section component={ScrollArea} grow mt="md">{links.map((link) => {
            const isActive = location.pathname === link.to;
            return (
              <RouterNavLink key={link.to} to={link.to} style={{ textDecoration: 'none' }}>
                <UnstyledButton
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    marginBottom: '4px',
                    borderRadius: '8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    background: isActive ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : 'transparent',
                    color: isActive ? 'white' : '#495057',
                    fontWeight: isActive ? 600 : 500,
                    transition: 'all 0.2s ease',
                    ':hover': {
                      background: isActive ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' : '#f1f3f5',
                    },
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = '#f1f3f5';
                      e.currentTarget.style.transform = 'translateX(4px)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = 'transparent';
                      e.currentTarget.style.transform = 'translateX(0)';
                    }
                  }}
                >
                  <Text size="lg">{link.icon}</Text>
                  <Text size="sm">{link.label}</Text>
                </UnstyledButton>
              </RouterNavLink>
            );
          })}
        </AppShell.Section>
      </AppShell.Navbar>
      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
};
