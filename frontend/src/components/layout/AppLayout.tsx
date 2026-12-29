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

  const logoSrc = `${import.meta.env.BASE_URL}logo.jpg`;
  const meta = ROUTE_TITLES[location.pathname] || { section: 'Operations', title: 'Command Overview' };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Brand Header with RealityTwin Emblem Logo */}
      <div className="flex h-[74px] items-center gap-3 border-b border-sky-200/10 px-4">
        <div className="liquid-logo-ring shrink-0">
          <img
            src={logoSrc}
            alt="RealityTwin"
            className="h-10 w-10 rounded-full object-cover bg-[#030812]"
          />
        </div>
        <div className="min-w-0">
          <p className="font-display truncate text-[16px] font-bold leading-tight tracking-tight text-white">
            Reality<span className="text-sky-300">Twin</span>
          </p>
          <p className="truncate text-[10px] font-medium tracking-wider text-sky-200/60">
            Predict Tomorrow
          </p>
        </div>
      </div>

      {/* Animated Liquid Glass Navigation */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-sky-200/45">
              {group.label}
            </p>
            <div className="space-y-1">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `liquid-nav-item ${isActive ? 'liquid-nav-item-active' : ''}`
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      {/* Account Footer */}
      <div className="border-t border-sky-200/10 p-3.5">
        <div className="glass-panel mb-2.5 flex items-center gap-2.5 rounded-xl p-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-sky-300/35 bg-gradient-to-br from-blue-600/60 to-cyan-500/40 text-xs font-semibold text-white">
            {getInitials(user?.fullName, user?.email)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-white">
              {user?.fullName || 'Operations Analyst'}
            </p>
            <p className="truncate text-[11px] text-sky-200/60">
              {user?.isDemo ? 'Simulation Workspace' : user?.email}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="liquid-btn-secondary w-full rounded-xl py-2 text-xs"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="relative flex min-h-screen text-slate-100">
      {/* Ambient liquid light orbs refracting behind frosted glass */}
      <div className="liquid-ambient" aria-hidden="true">
        <div className="liquid-orb liquid-orb-1" />
        <div className="liquid-orb liquid-orb-2" />
        <div className="liquid-orb liquid-orb-3" />
      </div>

      {/* Desktop Liquid Glass Sidebar */}
      <aside className="glass-chrome relative z-20 hidden w-[248px] shrink-0 border-r lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Liquid Glass Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#02060f]/70 backdrop-blur-md"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="glass-chrome relative z-10 w-64 border-r">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="liquid-btn-secondary absolute right-3 top-4 rounded-lg p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <header className="glass-header sticky top-0 z-30 flex h-[74px] items-center justify-between border-b px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="liquid-btn-secondary rounded-xl p-2 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span className="hidden text-sky-200/55 sm:inline">{meta.section}</span>
              <span className="hidden text-sky-200/25 sm:inline">/</span>
              <span className="font-display text-sm font-semibold text-white">{meta.title}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="glass-panel hidden items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-medium text-sky-100 sm:flex">
              <span
                className={`pulse-dot h-1.5 w-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
              />
              <span>{backendOnline ? 'Live Telemetry API' : 'Simulation Engine Ready'}</span>
            </div>
            <button
              type="button"
              onClick={() => navigate('/simulation')}
              className="liquid-btn rounded-xl px-4 py-2 text-xs"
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
