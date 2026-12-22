import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SuperAdminPage from './pages/SuperAdminPage';
import SuperAdminReportsPage from './pages/SuperAdminReportsPage';
import SuperAdminNotificationsPage from './pages/SuperAdminNotificationsPage';
import SuperAdminWhatsAppPage from './pages/SuperAdminWhatsAppPage';
import DashboardPage from './pages/DashboardPage';
import CustomersPage from './pages/CustomersPage';
import FabricsPage from './pages/FabricsPage';
import OrdersPage from './pages/OrdersPage';
import DebtsPage from './pages/DebtsPage';
import ExpensesPage from './pages/ExpensesPage';
import ReportsPage from './pages/ReportsPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoutes() {
  const { user, loading, t } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        {t('loading')}
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <Routes>
      <Route element={<Layout />}>
        {user.role === 'super_admin' ? (
          <>
            <Route path="/super-admin" element={<SuperAdminPage />} />
            <Route path="/super-admin/reports" element={<SuperAdminReportsPage />} />
            <Route path="/super-admin/notifications" element={<SuperAdminNotificationsPage />} />
            <Route path="/super-admin/whatsapp" element={<SuperAdminWhatsAppPage />} />
            <Route path="*" element={<Navigate to="/super-admin" replace />} />
          </>
        ) : (
          <>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/customers" element={<CustomersPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/fabrics" element={<FabricsPage />} />
            <Route path="/debts" element={<DebtsPage />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route
              path="/settings"
              element={
                <Navigate
                  to={user.role === 'shop_owner' ? '/settings/profile' : '/settings/branches'}
                  replace
                />
              }
            />
            <Route path="/settings/profile" element={<SettingsPage section="profile" />} />
            <Route path="/settings/branches" element={<SettingsPage section="branches" />} />
            <Route path="/settings/staff" element={<SettingsPage section="staff" />} />
            <Route path="/settings/theme" element={<SettingsPage section="theme" />} />
            <Route path="/settings/support" element={<SettingsPage section="support" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<ProtectedRoutes />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

