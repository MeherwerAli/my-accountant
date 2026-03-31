import { useState } from 'react';
import { TextInput, PasswordInput, Paper, Title, Button, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@example.com');
  const [password, setPassword] = useState('ChangeMe123!');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await login(email, password);
      notifications.show({ color: 'green', message: 'Logged in' });
      navigate('/');
    } catch (err: any) {
      notifications.show({ color: 'red', message: err?.response?.data?.error?.message || 'Login failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Paper shadow="xl" p="xl" radius="lg" w={420} style={{ background: 'rgba(255, 255, 255, 0.95)', backdropFilter: 'blur(10px)' }}>
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <Text size="50px" mb="xs">💼</Text>
          <Title order={2} mb="xs" style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            MyAccountant
          </Title>
          <Text size="sm" c="dimmed">
            Financial Management System
          </Text>
        </div>
        <Stack gap="md">
          <TextInput
            label="Email"
            placeholder="admin@example.com"
            size="md"
            value={email}
            onChange={(e) => setEmail(e.currentTarget.value)}
          />
          <PasswordInput
            label="Password"
            placeholder="Your password"
            size="md"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
          />
          <Button
            loading={loading}
            onClick={handleSubmit}
            fullWidth
            size="md"
            style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
            mt="md"
          >
            Sign in
          </Button>
        </Stack>
      </Paper>
    </div>
  );
};

export default LoginPage;
