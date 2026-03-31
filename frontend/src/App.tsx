import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import CashPaymentsPage from './pages/CashPaymentsPage';
import OfficialPaymentsPage from './pages/OfficialPaymentsPage';
import ClientsPage from './pages/ClientsPage';
import VendorsPage from './pages/VendorsPage';
import EmployeesPage from './pages/EmployeesPage';
import InvoicesPage from './pages/InvoicesPage';
import VendorBillsPage from './pages/VendorBillsPage';
import SalariesPage from './pages/SalariesPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const App = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="cash-payments" element={<CashPaymentsPage />} />
        <Route path="official-payments" element={<OfficialPaymentsPage />} />
        <Route path="clients" element={<ClientsPage />} />
        <Route path="vendors" element={<VendorsPage />} />
        <Route path="employees" element={<EmployeesPage />} />
        <Route path="invoices" element={<InvoicesPage />} />
        <Route path="vendor-bills" element={<VendorBillsPage />} />
        <Route path="salaries" element={<SalariesPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
};

export default App;
