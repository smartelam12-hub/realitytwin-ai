import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CloudRain,
  FlaskConical,
  Globe,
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
      label: 'Monitored Zones',
      value: data.total_zones,
      sub: data.city.city_name,
      icon: Layers,
      accent: 'text-sky-400',
    },
    {
      label: 'Simulations Run',
      value: data.total_simulations,
      sub: 'Stored scenarios',
      icon: FlaskConical,
      accent: 'text-blue-400',
    },
    {
      label: 'High-Risk Zones',
      value: data.high_risk_zones,
      sub: 'Risk index ≥ 60',
      icon: ShieldAlert,
      accent: 'text-red-400',
    },
    {
      label: 'Mean Risk Index',
      value: data.avg_risk_score.toFixed(1),
      sub: 'Across all sectors',
      icon: CloudRain,
      accent: 'text-amber-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Operational Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold text-white">{data.city.city_name}</h1>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-700/80 bg-[#0d131f] px-2 py-0.5 text-[11px] font-medium text-slate-300">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  backendOnline ? 'bg-emerald-400' : 'bg-sky-400'
                }`}
              />
              {backendOnline ? 'API Connected' : 'Simulation Mode'}
            </span>
          </div>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">{data.city.description}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link
            to="/map"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-[#0d131f] px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-[#111827] hover:text-white"
          >
            <Globe className="h-3.5 w-3.5 text-sky-400" />
            3D Rain Map
          </Link>
          <Link
            to="/digital-twin"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
          >
            Open 3D Twin
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, sub, icon: Icon, accent }) => (
          <div key={label} className="glass-panel glass-panel-hover rounded-xl p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {label}
                </p>
                <p className="font-display tabular-nums mt-2 text-3xl font-bold text-white">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{sub}</p>
              </div>
              <div className={`rounded-lg border border-slate-800 bg-[#0a0f19] p-2.5 ${accent}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 3D Preview + Environmental Chart */}
      <div className="grid gap-5 xl:grid-cols-5">
        <div className="glass-panel rounded-xl p-4 xl:col-span-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                3D Digital Twin Viewport
              </h2>
              <p className="text-xs text-slate-400">
                Interactive terrain hydrology — drag to orbit, click any sector to inspect
              </p>
            </div>
            {selectedZone && (
              <RiskBadge category={selectedZone.risk_category} score={selectedZone.risk_score} />
            )}
          </div>
          <CityScene3D
            zones={data.zones}
            selectedZoneCode={selectedZone?.zone_code || null}
            onSelectZone={setSelectedZone}
            rainfallMm={selectedZone?.latest_rainfall_mm || 120}
            heightClass="h-[360px]"
          />
          {selectedZone && (
            <div className="mt-3 grid grid-cols-2 gap-3 rounded-lg border border-slate-800/80 bg-[#0a0f19] p-3 text-xs sm:grid-cols-4">
              <div>
                <span className="text-[11px] text-slate-500">Selected Sector</span>
                <p className="font-semibold text-white">{selectedZone.zone_code}</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Elevation</span>
                <p className="tabular-nums font-mono text-slate-200">{selectedZone.elevation} m</p>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Drainage Capacity</span>
                <p className="tabular-nums font-mono text-sky-300">
                  {selectedZone.drainage_capacity}%
                </p>
              </div>
              <div>
                <span className="text-[11px] text-slate-500">Est. Water Depth</span>
                <p className="tabular-nums font-mono text-sky-300">
                  {selectedZone.latest_water_level_m} m
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel flex flex-col rounded-xl p-5 xl:col-span-2">
          <div className="mb-4 flex items-start justify-between">
            <div>
              <h2 className="font-display text-sm font-semibold text-white">
                Hydrology &amp; Drainage Load
              </h2>
              <p className="text-xs text-slate-400">
                Rainfall intensity (mm) vs stormwater load (%)
              </p>
            </div>
          </div>
          <div className="min-h-[280px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.environmental_series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="drainGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis dataKey="time" stroke="#64748b" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0d131f',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#e2e8f0',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="rainfall_mm"
                  name="Rainfall (mm)"
                  stroke="#0ea5e9"
                  fill="url(#rainGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="drainage_load_pct"
                  name="Drainage Load (%)"
                  stroke="#94a3b8"
                  fill="url(#drainGrad)"
                  strokeWidth={1.75}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-[11px] text-slate-500">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-sky-500" />
                Rainfall
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="h-2 w-2 rounded-full bg-slate-400" />
                Drainage Load
              </span>
            </div>
            <span>Synthetic baseline</span>
          </div>
        </div>
      </div>

      {/* Recent Simulations Table */}
      <div className="glass-panel rounded-xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">Recent Simulations</h2>
            <p className="text-xs text-slate-400">Latest modeled rainfall stress tests</p>
          </div>
          <Link to="/compare" className="text-xs font-medium text-sky-400 hover:text-sky-300">
            Compare Scenarios →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="pb-3 pr-4">Scenario</th>
                <th className="pb-3 pr-4">Rainfall</th>
                <th className="pb-3 pr-4">Duration</th>
                <th className="pb-3 pr-4">Affected Zones</th>
                <th className="pb-3 pr-4">Peak Risk</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {data.recent_simulations.map((sim) => {
                const riskPct = Math.min(100, Math.max(0, sim.max_risk_score));
                const barColor =
                  riskPct >= 75 ? 'bg-red-500' : riskPct >= 55 ? 'bg-amber-500' : 'bg-emerald-500';
                return (
                  <tr key={sim.id} className="transition-colors hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-medium text-slate-100">{sim.scenario_name}</td>
                    <td className="tabular-nums py-3 pr-4 font-mono text-sky-300">
                      {sim.rainfall_mm} mm
                    </td>
                    <td className="tabular-nums py-3 pr-4 font-mono text-slate-300">
                      {sim.duration_hours} hr
                    </td>
                    <td className="py-3 pr-4 text-slate-300">{sim.affected_zones} sectors</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-800">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${riskPct}%` }} />
                        </div>
                        <span className="tabular-nums font-mono text-xs text-slate-200">
                          {sim.max_risk_score.toFixed(1)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3">
                      <span className="rounded-md border border-slate-700/80 bg-[#0a0f19] px-2 py-0.5 text-[11px] font-medium capitalize text-slate-300">
                        {sim.simulation_status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
