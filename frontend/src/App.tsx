import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { DigitalTwinPage } from './pages/DigitalTwinPage';
import { SimulationPage } from './pages/SimulationPage';
import { PredictionsPage } from './pages/PredictionsPage';
import { RoutesPage } from './pages/RoutesPage';
import { GisExplorerPage } from './pages/GisExplorerPage';
import { MapViewPage } from './pages/MapViewPage';
import { ScenarioComparePage } from './pages/ScenarioComparePage';
import { ReportsPage } from './pages/ReportsPage';
import { AdminPage } from './pages/AdminPage';
import { FALLBACK_DASHBOARD, getDashboard } from './services/api';
import type { DashboardData } from './types';

const ProtectedRoutes: React.FC = () => {
  const { user, loading } = useAuth();
  const [dashboard, setDashboard] = useState<DashboardData>(FALLBACK_DASHBOARD);
  const [backendOnline, setBackendOnline] = useState(false);

  useEffect(() => {
    void getDashboard().then(({ data, backendOnline: online }) => {
      setDashboard(data);
      setBackendOnline(online);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b14] text-sm text-cyan-300">
        Initializing RealityTwin AI...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <Routes>
      <Route element={<AppLayout backendOnline={backendOnline} />}>
        <Route path="/dashboard" element={<DashboardPage data={dashboard} backendOnline={backendOnline} />} />
        <Route path="/digital-twin" element={<DigitalTwinPage zones={dashboard.zones} />} />
        <Route path="/simulation" element={<SimulationPage />} />
        <Route path="/predictions" element={<PredictionsPage zones={dashboard.zones} />} />
        <Route path="/routes" element={<RoutesPage />} />
        <Route path="/gis" element={<GisExplorerPage zones={dashboard.zones} />} />
        <Route path="/map" element={<MapViewPage zones={dashboard.zones} />} />
        <Route path="/compare" element={<ScenarioComparePage zones={dashboard.zones} />} />
        <Route path="/reports" element={<ReportsPage data={dashboard} />} />
        <Route path="/admin" element={<AdminPage data={dashboard} />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Route>
    </Routes>
  );
};

export function App() {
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

export default App;
