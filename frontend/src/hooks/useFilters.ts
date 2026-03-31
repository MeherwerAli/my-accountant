import { useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePaymentFilter } from '../context/PaymentFilterContext';

export const useFilters = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { paymentFilter } = usePaymentFilter();

  const filters = useMemo(() => {
    const params: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      params[key] = value;
    });
    return params;
  }, [searchParams]);

  const setFilter = useCallback(
    (key: string, value?: string) => {
      const next = new URLSearchParams(searchParams);
      if (value && value.length) next.set(key, value);
      else next.delete(key);
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const resetFilters = useCallback(() => {
    setSearchParams(new URLSearchParams());
  }, [setSearchParams]);

  const toQueryString = useCallback(() => {
    const next = new URLSearchParams(searchParams);
    
    // Add payment filter from context if not 'all'
    if (paymentFilter !== 'all') {
      next.set('paymentType', paymentFilter);
    }
    
    const qs = next.toString();
    return qs ? `?${qs}` : '';
  }, [searchParams, paymentFilter]);

  return { filters, setFilter, resetFilters, toQueryString, paymentFilter };
};
