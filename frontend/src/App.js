import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import Toast from './components/Toast';
import SetupGate from './components/SetupGate';
import Landing from './pages/Landing';
import AppShell from './components/AppShell';
import Dashboard from './pages/Dashboard';
import GeneratePayroll from './pages/GeneratePayroll';
import Employees from './pages/Employees';
import BulkUpload from './pages/BulkUpload';
import History from './pages/History';
import Reports from './pages/Reports';
import Analytics from './pages/Analytics';
import Leaves from './pages/Leaves';
import Templates from './pages/Templates';
import Settings from './pages/Settings';
import Billing from './pages/Billing';

function ThemeBoot() {
  useEffect(() => {
    const t = localStorage.getItem('pg-theme') || 'dark';
    document.documentElement.setAttribute('data-theme', t);
  }, []);
  return null;
}

function Protected({ children }) {
  const { user } = useAuth();
  if (user === undefined) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><span className="spinner"></span></div>;
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function LandingOrApp() {
  const { user } = useAuth();
  const nav = useNavigate();
  useEffect(() => {
    if (user) nav('/app/dashboard', { replace: true });
  }, [user, nav]);
  return <Landing />;
}

export default function App() {
  return (
    <AuthProvider>
      <ThemeBoot />
      <Toast />
      <SetupGate>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingOrApp />} />
          <Route path="/app" element={<Protected><AppShell /></Protected>}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="payroll" element={<GeneratePayroll />} />
            <Route path="employees" element={<Employees />} />
            <Route path="bulk" element={<BulkUpload />} />
            <Route path="history" element={<History />} />
            <Route path="reports" element={<Reports />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="leaves" element={<Leaves />} />
            <Route path="templates" element={<Templates />} />
            <Route path="settings" element={<Settings />} />
            <Route path="billing" element={<Billing />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </SetupGate>
    </AuthProvider>
  );
}
