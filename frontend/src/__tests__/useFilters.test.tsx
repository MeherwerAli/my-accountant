import { renderHook, act } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { useFilters } from '../hooks/useFilters';
import { PaymentFilterProvider } from '../context/PaymentFilterContext';

describe('useFilters', () => {
  const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <MemoryRouter initialEntries={[{ pathname: '/', search: '?startDate=2023-01-01' }]}>
      <PaymentFilterProvider>
        <Routes>
          <Route path="/" element={<>{children}</>} />
        </Routes>
      </PaymentFilterProvider>
    </MemoryRouter>
  );

  it('reads existing search params', () => {
    const { result } = renderHook(() => useFilters(), { wrapper });
    expect(result.current.filters.startDate).toBe('2023-01-01');
  });

  it('sets and resets filters', () => {
    const { result } = renderHook(() => useFilters(), { wrapper });
    act(() => result.current.setFilter('partyIds', 'a,b'));
    expect(result.current.filters.partyIds).toBe('a,b');
    act(() => result.current.resetFilters());
    expect(result.current.filters.partyIds).toBeUndefined();
  });
});
