import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MantineProvider } from '@mantine/core';
import { FilterBar } from '../components/FilterBar';
import { api } from '../api/client';
import { PaymentFilterProvider } from '../context/PaymentFilterContext';

vi.mock('../api/client', () => {
  const mockGet = vi.fn((url: string) => {
    if (url === '/clients' || url === '/vendors') {
      return Promise.resolve({ data: { data: [{ id: '1', name: 'Foo' }] } });
    }
    if (url === '/employees') {
      return Promise.resolve({ data: [{ id: 'emp', name: 'E1' }] });
    }
    return Promise.resolve({ data: [] });
  });
  return { api: { get: mockGet } };
});

describe('FilterBar', () => {
  it('loads filter options from API', async () => {
    const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
      <MantineProvider>
        <MemoryRouter>
          <PaymentFilterProvider>
            <Routes>
              <Route path="/" element={<>{children}</>} />
            </Routes>
          </PaymentFilterProvider>
        </MemoryRouter>
      </MantineProvider>
    );

    render(<FilterBar showEmployees />, { wrapper });

    await waitFor(() => {
      expect((api.get as any).mock.calls.length).toBeGreaterThan(0);
    });
  });
});
