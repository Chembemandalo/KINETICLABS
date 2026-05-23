/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sidebar } from './components/Sidebar';
import { MainContent } from './components/MainContent';
import { VehiclesContent } from './components/VehiclesContent';
import { TrackingContent } from './components/TrackingContent';
import { ReportsContent } from './components/ReportsContent';
import { AdminContent } from './components/AdminContent';
import { WorkshopContent } from './components/WorkshopContent';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { TruckersContent } from './components/TruckersContent';
import { SettingsContent } from './components/SettingsContent';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Protected Routes (Authenticated Layout) */}
          <Route
            path="/*"
            element={
              <div className="flex h-screen bg-bg-base text-text-base antialiased font-sans">
                <Sidebar />
                <Routes>
                  <Route path="dashboard" element={<MainContent />} />
                  <Route path="vehicles" element={<VehiclesContent />} />
                  <Route path="truckers" element={<TruckersContent />} />
                  <Route path="tracking" element={<TrackingContent />} />
                  <Route path="workshop" element={<WorkshopContent />} />
                  <Route path="reports" element={<ReportsContent />} />
                  <Route path="admin" element={<AdminContent />} />
                  <Route path="settings" element={<SettingsContent />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </div>
            }
          />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
