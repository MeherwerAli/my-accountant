import { createContext, useContext, useState, ReactNode } from 'react';

type PaymentType = 'all' | 'cash' | 'official';

interface PaymentFilterContextType {
  paymentFilter: PaymentType;
  setPaymentFilter: (filter: PaymentType) => void;
}

const PaymentFilterContext = createContext<PaymentFilterContextType | undefined>(undefined);

export const PaymentFilterProvider = ({ children }: { children: ReactNode }) => {
  const [paymentFilter, setPaymentFilter] = useState<PaymentType>('all');

  return (
    <PaymentFilterContext.Provider value={{ paymentFilter, setPaymentFilter }}>
      {children}
    </PaymentFilterContext.Provider>
  );
};

export const usePaymentFilter = () => {
  const context = useContext(PaymentFilterContext);
  if (!context) {
    throw new Error('usePaymentFilter must be used within PaymentFilterProvider');
  }
  return context;
};
