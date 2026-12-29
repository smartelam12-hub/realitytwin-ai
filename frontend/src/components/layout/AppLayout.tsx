import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  BrainCircuit,
  FileText,
  FlaskConical,
  GitCompareArrows,
  Globe,
  LayoutDashboard,
  LogOut,
  Map,
  Menu,
  Play,
  Route,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface NavGroup {
  label: string;
  items: Array<{ to: string; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { to: '/dashboard', label: 'Command Overview', icon: LayoutDashboard },
      { to: '/digital-twin', label: '3D Digital Twin', icon: Box },
      { to: '/map', label: '3D Rain Map', icon: Globe },
      { to: '/gis', label: 'GIS Explorer', icon: Map },
    ],
  },
  {
    label: 'Modeling & AI',
    items: [
      { to: '/simulation', label: 'Simulation Lab', icon: FlaskConical },
      { to: '/predictions', label: 'Risk Predictions', icon: BrainCircuit },
      { to: '/compare', label: 'Scenario Compare', icon: GitCompareArrows },
    ],
  },
  {
    label: 'Response',
    items: [
      { to: '/routes', label: 'Route Intelligence', icon: Route },
      { to: '/reports', label: 'Reports Center', icon: FileText },
      { to: '/admin', label: 'System Admin', icon: Settings },
    ],
  },
];

const ROUTE_TITLES: Record<string, { section: string; title: string }> = {
  '/dashboard': { section: 'Operations', title: 'Command Overview' },
  '/digital-twin': { section: 'Operations', title: '3D Digital Twin' },
  '/map': { section: 'Operations', title: '3D Rain & Flood Map' },
  '/gis': { section: 'Operations', title: 'GIS Explorer' },
  '/simulation': { section: 'Modeling & AI', title: 'Simulation Lab' },
  '/predictions': { section: 'Modeling & AI', title: 'Risk Predictions' },
  '/compare': { section: 'Modeling & AI', title: 'Scenario Compare' },
  '/routes': { section: 'Response', title: 'Route Intelligence' },
  '/reports': { section: 'Response', title: 'Reports Center' },
  '/admin': { section: 'Response', title: 'System Admin' },
};

function getInitials(name?: string, email?: string): string {
  const source = name || email || 'RT';
  const parts = source.trim().split(/[\s.@]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export const AppLayout: React.FC<{ backendOnline?: boolean }> = ({ backendOnline = false }) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const meta = ROUTE_TITLES[location.pathname] || { section: 'Operations', title: 'Command Overview' };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex h-16 items-center gap-3 border-b border-slate-800/80 px-5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500 text-slate-950">
          <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 2L3 7l9 5 9-5-9-5z" />
            <path d="M3 12l9 5 9-5" />
            <path d="M3 17l9 5 9-5" />
          </svg>
        </div>
        <div className="min-w-0">
          <p className="font-display truncate text-[15px] font-bold leading-tight text-white">
            RealityTwin
          </p>
          <p className="truncate text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Flood Ops Platform
          </p>
        </div>
      </div>

      {/* Grouped navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              {group.label}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `group flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-sky-500/12 text-sky-300 ring-1 ring-inset ring-sky-500/25'
                        : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-90" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="border-t border-slate-800/80 p-3.5">
        <div className="mb-2.5 flex items-center gap-2.5 rounded-lg border border-slate-800/80 bg-[#0a0f19] p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-800 text-xs font-semibold text-sky-300">
            {getInitials(user?.fullName, user?.email)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-100">
              {user?.fullName || 'Operations Analyst'}
            </p>
            <p className="truncate text-[11px] text-slate-500">
              {user?.isDemo ? 'Simulation Workspace' : user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-800 py-1.5 text-xs font-medium text-slate-400 transition hover:border-slate-700 hover:bg-slate-800/60 hover:text-slate-100"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#090d14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-slate-800/80 bg-[#0b1019] lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 border-r border-slate-800 bg-[#0b1019]">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#090d14]/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-slate-800 p-2 text-slate-300 transition hover:bg-slate-800/60 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden text-slate-500 sm:inline">{meta.section}</span>
              <span className="hidden text-slate-700 sm:inline">/</span>
              <span className="font-display text-sm font-semibold text-white">{meta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 rounded-full border border-slate-800 bg-[#0d131f] px-3 py-1.5 text-[11px] font-medium text-slate-300 sm:flex">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
              />
              <span>{backendOnline ? 'Live Telemetry API' : 'Local Simulation Engine'}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/simulation')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
            >
              <Play className="h-3 w-3 fill-current" />
              Run Simulation
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
