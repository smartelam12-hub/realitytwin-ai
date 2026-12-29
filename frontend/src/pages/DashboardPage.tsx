import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  CloudRain,
  FlaskConical,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { DashboardData, Zone } from '../types';
import { CityScene3D } from '../components/digital-twin/CityScene3D';
import { RiskBadge } from '../components/dashboard/RiskBadge';

export const DashboardPage: React.FC<{ data: DashboardData; backendOnline: boolean }> = ({
  data,
  backendOnline,
}) => {
  const [selectedZone, setSelectedZone] = useState<Zone | null>(data.zones[0] || null);

  const kpis = [
    {
      label: 'Total Zones',
      value: data.total_zones,
      sub: data.city.city_name,
      icon: Layers,
      accent: 'text-cyan-400',
    },
    {
      label: 'Simulations Run',
      value: data.total_simulations,
      sub: 'Scenarios stored',
      icon: FlaskConical,
      accent: 'text-blue-400',
    },
    {
      label: 'High-Risk Zones',
      value: data.high_risk_zones,
      sub: 'Score ≥ 60 / 100',
      icon: ShieldAlert,
      accent: 'text-rose-400',
    },
    {
      label: 'Avg Risk Index',
      value: data.avg_risk_score.toFixed(1),
      sub: 'Synthetic baseline',
      icon: CloudRain,
      accent: 'text-amber-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800/80 bg-gradient-to-r from-[#0e1729] to-[#0b1322] p-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-white">{data.city.city_name}</h1>
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
              {backendOnline ? 'Synthetic Demo API' : 'Offline Synthetic Demo'}
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-400">{data.city.description}</p>
        </div>
        <div className="flex shrink-0 gap-2.5">
          <Link
            to="/digital-twin"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white"
          >
            Full 3D Twin
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            to="/simulation"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400"
          >
            New Scenario
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent }) => (
          <div key={label} className="glass-panel glass-panel-hover rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</p>
                <p className="font-display mt-2 text-3xl font-bold text-white">{value}</p>
                <p className="mt-1 text-xs text-slate-500">{sub}</p>
              </div>
              <div className={`rounded-lg border border-slate-800 bg-slate-900/70 p-2.5 ${accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3D Preview + Environmental Chart */}
      <div className="grid gap-6 xl:grid-cols-5">
        <div className="glass-panel rounded-xl p-4 xl:col-span-3">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-white">3D Digital Twin Preview</h2>
              <p className="text-xs text-slate-400">Drag to rotate, scroll to zoom, click any zone block</p>
            </div>
            {selectedZone && <RiskBadge category={selectedZone.risk_category} score={selectedZone.risk_score} />}
          </div>
          <CityScene3D
            zones={data.zones}
            selectedZoneCode={selectedZone?.zone_code || null}
            onSelectZone={setSelectedZone}
            rainfallMm={selectedZone?.latest_rainfall_mm || 120}
            heightClass="h-[340px]"
          />
          {selectedZone && (
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-800/80 bg-slate-950/60 p-3 text-xs sm:grid-cols-4">
              <div>
                <span className="text-slate-500">Selected Zone</span>
                <p className="font-medium text-white">{selectedZone.zone_code}</p>
              </div>
              <div>
                <span className="text-slate-500">Elevation</span>
                <p className="font-mono text-cyan-300">{selectedZone.elevation} m</p>
              </div>
              <div>
                <span className="text-slate-500">Drainage Cap.</span>
                <p className="font-mono text-slate-200">{selectedZone.drainage_capacity}%</p>
              </div>
              <div>
                <span className="text-slate-500">Water Level</span>
                <p className="font-mono text-blue-300">{selectedZone.latest_water_level_m} m</p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel flex flex-col rounded-xl p-5 xl:col-span-2">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-white">Environmental Monitoring</h2>
            <p className="text-xs text-slate-400">Rainfall (mm) &amp; drainage load trend (synthetic demo)</p>
          </div>
          <div className="min-h-[260px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.environmental_series}>
                <defs>
                  <linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="drainGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rainfall_mm"
                  name="Rainfall (mm)"
                  stroke="#22d3ee"
                  fill="url(#rainGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="drainage_load_pct"
                  name="Drainage Load (%)"
                  stroke="#3b82f6"
                  fill="url(#drainGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-[11px] text-amber-200/90">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Phase 1 baseline data. Real sensor/IMD feeds integrate in Phase 3.</span>
          </div>
        </div>
      </div>

      {/* Recent Simulations Table */}
      <div className="glass-panel rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-white">Recent Simulations</h2>
          <Link to="/compare" className="text-xs font-medium text-cyan-400 hover:text-cyan-300">
            Compare Scenarios →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4">Scenario</th>
                <th className="pb-3 pr-4">Rainfall</th>
                <th className="pb-3 pr-4">Duration</th>
                <th className="pb-3 pr-4">Affected Zones</th>
                <th className="pb-3 pr-4">Max Risk</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {data.recent_simulations.map((sim) => (
                <tr key={sim.id} className="hover:bg-slate-800/30">
                  <td className="py-3 pr-4 font-medium text-slate-100">{sim.scenario_name}</td>
                  <td className="py-3 pr-4 font-mono text-cyan-300">{sim.rainfall_mm} mm</td>
                  <td className="py-3 pr-4 font-mono text-slate-300">{sim.duration_hours} hr</td>
                  <td className="py-3 pr-4 text-slate-300">{sim.affected_zones} zones</td>
                  <td className="py-3 pr-4 font-mono text-slate-200">{sim.max_risk_score.toFixed(1)}</td>
                  <td className="py-3">
                    <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs capitalize text-slate-200">
                      {sim.simulation_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
