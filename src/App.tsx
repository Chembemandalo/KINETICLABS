import React, { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { MainContent } from './components/MainContent';
import { VehiclesContent } from './components/VehiclesContent';
import { TrackingContent } from './components/TrackingContent';
import { ReportsContent } from './components/ReportsContent';
import { AdminContent } from './components/AdminContent';
import { WorkshopContent } from './components/WorkshopContent';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { RegisterPage } from './components/RegisterPage';
import { PendingApproval } from './components/PendingApproval';
import { TruckersContent } from './components/TruckersContent';
import { DriversContent } from './components/DriversContent';
import { SettingsContent } from './components/SettingsContent';
import { NominationContent } from './components/NominationContent';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { getAuthUser } from './lib/auth';

const queryClient = new QueryClient();

export { queryClient };

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<'loading' | 'ok' | 'redirect'>('loading');
  const navigate = useNavigate();

  useEffect(() => {
    const user = getAuthUser();
    if (!user) {
      setStatus('redirect');
      navigate('/login', { replace: true });
    } else {
      setStatus('ok');
    }
  }, [navigate]);

  if (status === 'redirect') return null;

  return (
    <div className="flex h-screen bg-bg-base text-text-base antialiased font-sans">
      <Sidebar />
      {children}
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/pending-approval" element={<PendingApproval />} />

          {/* Protected Routes */}
          <Route path="/dashboard" element={<ProtectedLayout><MainContent /></ProtectedLayout>} />
          <Route path="/vehicles" element={<ProtectedLayout><VehiclesContent /></ProtectedLayout>} />
          <Route path="/nomination" element={<ProtectedLayout><NominationContent /></ProtectedLayout>} />
          <Route path="/truckers" element={<ProtectedLayout><TruckersContent /></ProtectedLayout>} />
          <Route path="/drivers" element={<ProtectedLayout><DriversContent /></ProtectedLayout>} />
          <Route path="/tracking" element={<ProtectedLayout><TrackingContent /></ProtectedLayout>} />
          <Route path="/workshop" element={<ProtectedLayout><WorkshopContent /></ProtectedLayout>} />
          <Route path="/reports" element={<ProtectedLayout><ReportsContent /></ProtectedLayout>} />
          <Route path="/admin" element={<ProtectedLayout><AdminContent /></ProtectedLayout>} />
          <Route path="/settings" element={<ProtectedLayout><SettingsContent /></ProtectedLayout>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
