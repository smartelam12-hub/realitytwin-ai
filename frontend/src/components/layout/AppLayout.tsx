import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Box,
  BrainCircuit,
  FileText,
  FlaskConical,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Route,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/digital-twin', label: '3D Digital Twin', icon: Box },
  { to: '/simulation', label: 'Simulation Lab', icon: FlaskConical },
  { to: '/predictions', label: 'AI Predictions', icon: BrainCircuit },
  { to: '/gis', label: 'GIS Explorer', icon: Map },
  { to: '/map', label: 'Photorealistic 3D Map', icon: Map },
  { to: '/routes', label: 'Route Intelligence', icon: Route },
  { to: '/compare', label: 'Scenario Compare', icon: GitCompareArrows },
  { to: '/reports', label: 'Reports Center', icon: FileText },
  { to: '/admin', label: 'Admin Panel', icon: Settings },
];

export const AppLayout: React.FC<{ backendOnline?: boolean }> = ({ backendOnline = false }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-slate-800/80 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-600 text-slate-950 shadow-lg shadow-cyan-500/20">
          <Box className="h-5 w-5 stroke-[2.2]" />
        </div>
        <div>
          <p className="font-display text-base font-bold tracking-tight text-white">RealityTwin AI</p>
          <p className="text-[11px] text-cyan-400/90">Urban Flood Twin v0.1</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? 'border border-cyan-500/30 bg-cyan-500/10 text-cyan-300'
                  : 'border border-transparent text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`
            }
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="border-t border-slate-800/80 p-4">
        <div className="mb-3 rounded-lg border border-slate-800 bg-slate-900/60 p-3">
          <p className="truncate text-sm font-medium text-slate-100">{user?.fullName || 'Guest Researcher'}</p>
          <p className="truncate text-xs text-slate-400">{user?.email || 'demo@realitytwin.ai'}</p>
          {user?.isDemo && (
            <span className="mt-2 inline-block rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300">
              DEMO MODE
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700/70 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-200"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#070b14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-[#0a101d]/95 lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-slate-800 bg-[#0a101d]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#070b14]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                MetroTwin Demo City
              </p>
              <p className="text-sm font-semibold text-white">Command Centre</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-slate-700/70 bg-slate-900/70 px-3 py-1 text-xs sm:flex">
              <Activity className={`h-3.5 w-3.5 ${backendOnline ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span className="text-slate-300">
                {backendOnline ? 'FastAPI Online' : 'Demo Fallback Mode'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/simulation')}
              className="rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110"
            >
              Start Simulation
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
