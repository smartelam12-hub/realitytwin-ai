import React, { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Database, ShieldCheck, Server } from 'lucide-react';
import type { DashboardData } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface HealthStatus {
  backend: string;
  version?: string;
  supabase_configured?: boolean;
  supabase_connected?: boolean;
  data_mode?: string;
}

interface EnvRecord {
  zone_code: string;
  rainfall_mm: number;
  duration_hours: number;
  water_level_m: number | null;
  source_type: string;
  observation_time: string;
}

export const AdminPage: React.FC<{ data: DashboardData }> = ({ data }) => {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [records, setRecords] = useState<EnvRecord[]>([]);

  useEffect(() => {
    void fetch(`${API_BASE}/api/health`)
      .then((r) => (r.ok ? r.json() : null))
      .then((h) => setHealth(h))
      .catch(() => setHealth({ backend: 'offline' }));

    void fetch(`${API_BASE}/api/data/records`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => setRecords(res?.records || []))
      .catch(() => setRecords([]));
  }, []);

  const securityChecks = [
    'Row Level Security (RLS) enabled on all 13 public tables',
    'PostGIS isolated inside extensions schema (spatial_ref_sys protected)',
    'Supabase service_role key restricted to backend .env only',
    'Admin checks read public.profiles (never editable user_metadata)',
    'Synthetic demo data explicitly tagged source_type = synthetic_demo',
  ];

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
          Phase 6 &amp; 7 — System Operations &amp; Security
        </span>
        <h1 className="font-display mt-1.5 text-2xl font-bold text-white">Admin Panel</h1>
        <p className="mt-1 text-sm text-slate-400">
          Monitor live API/database connectivity, inspect zone registries, review uploaded CSV records, and verify security controls.
        </p>
      </div>

      {/* Health cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="glass-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-400">FastAPI Backend</span>
            <Server className="h-4 w-4 text-cyan-400" />
          </div>
          <p className={`font-display mt-2 text-2xl font-bold ${health?.backend === 'online' ? 'text-emerald-400' : 'text-amber-300'}`}>
            {health?.backend === 'online' ? 'Online' : 'Offline'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500">v{health?.version || '0.1.0'}</p>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-400">Supabase PostGIS</span>
            <Database className="h-4 w-4 text-blue-400" />
          </div>
          <p className={`font-display mt-2 text-2xl font-bold ${health?.supabase_connected ? 'text-emerald-400' : 'text-amber-300'}`}>
            {health?.supabase_connected ? 'Connected' : 'Demo Mode'}
          </p>
          <p className="mt-1 font-mono text-[11px] text-slate-500">mode: {health?.data_mode || 'synthetic_demo'}</p>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-slate-400">Uploaded Records</span>
            <Activity className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="font-display mt-2 text-2xl font-bold text-white">{records.length}</p>
          <p className="mt-1 text-[11px] text-slate-500">Session CSV ingestions</p>
        </div>
      </div>

      {/* Zone Registry */}
      <div className="glass-panel rounded-xl p-5">
        <h2 className="font-display mb-4 text-base font-semibold text-white">City &amp; Zone Registry — {data.city.city_name}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                <th className="pb-2 pr-3">Code</th>
                <th className="pb-2 pr-3">Name</th>
                <th className="pb-2 pr-3">Type</th>
                <th className="pb-2 pr-3">Elevation</th>
                <th className="pb-2 pr-3">Drainage</th>
                <th className="pb-2 pr-3">Population</th>
                <th className="pb-2">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.zones.map((z) => (
                <tr key={z.id}>
                  <td className="py-2.5 pr-3 font-mono text-cyan-300">{z.zone_code}</td>
                  <td className="py-2.5 pr-3 font-medium text-white">{z.zone_name}</td>
                  <td className="py-2.5 pr-3 capitalize text-slate-300">{z.zone_type}</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">{z.elevation} m</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">{z.drainage_capacity}%</td>
                  <td className="py-2.5 pr-3 font-mono text-slate-300">{z.population_est.toLocaleString()}</td>
                  <td className="py-2.5"><RiskBadge category={z.risk_category} score={z.risk_score} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Security & Uploaded Logs */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 flex items-center gap-2 text-base font-semibold text-white">
            <ShieldCheck className="h-5 w-5 text-emerald-400" /> Security Architecture Checklist
          </h2>
          <ul className="space-y-2.5 text-xs text-slate-300">
            {securityChecks.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 text-base font-semibold text-white">Recent CSV Uploads</h2>
          {records.length === 0 ? (
            <p className="text-xs text-slate-400">
              No CSV uploads in the current backend session yet. Visit <strong>GIS Explorer</strong> to upload environmental data.
            </p>
          ) : (
            <div className="max-h-56 space-y-2 overflow-y-auto pr-1 text-xs">
              {records.slice(0, 12).map((r, i) => (
                <div key={i} className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
                  <span className="font-mono text-cyan-300">{r.zone_code}</span>
                  <span className="font-mono text-slate-200">{r.rainfall_mm} mm / {r.duration_hours} hr</span>
                  <span className="text-slate-500">{r.source_type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
