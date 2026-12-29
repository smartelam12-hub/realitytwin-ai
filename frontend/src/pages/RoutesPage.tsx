import React, { useEffect, useState } from 'react';
import { CheckCircle2, Navigation, Route as RouteIcon } from 'lucide-react';
import { analyzeRoutes } from '../services/api';
import type { RouteOption } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';

export const RoutesPage: React.FC = () => {
  const [rainfallMm, setRainfallMm] = useState(120);
  const [routes, setRoutes] = useState<RouteOption[]>([]);

  useEffect(() => {
    void analyzeRoutes({
      origin: 'Zone A - Riverfront Core',
      destination: 'Zone E - North Highlands',
      rainfall_mm: rainfallMm,
    }).then(setRoutes);
  }, [rainfallMm]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Route Intelligence</h1>
          <p className="mt-1 text-sm text-slate-400">
            Compare risk-weighted alternative corridors under simulated rainfall conditions.
          </p>
        </div>
        <div className="glass-panel flex items-center gap-3 rounded-xl px-4 py-2.5">
          <span className="text-xs text-slate-300">Rainfall Scenario</span>
          <input
            type="range"
            min={20}
            max={200}
            value={rainfallMm}
            onChange={(e) => setRainfallMm(Number(e.target.value))}
            className="w-28 accent-cyan-400"
          />
          <span className="w-14 text-right font-mono text-xs text-cyan-300">{rainfallMm} mm</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {routes.map((route) => (
          <div
            key={route.route_id}
            className={`glass-panel rounded-xl p-5 ${
              route.is_recommended ? 'border-emerald-500/45 bg-emerald-500/5' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <RouteIcon className={`h-4 w-4 ${route.is_recommended ? 'text-emerald-400' : 'text-slate-400'}`} />
                <h2 className="font-display text-base font-semibold text-white">{route.name}</h2>
              </div>
              <RiskBadge category={route.risk_level} score={route.risk_score} />
            </div>

            {route.is_recommended && (
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Recommended Safe Alternative
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-slate-950/60 p-2.5">
                <span className="text-slate-500">Distance</span>
                <p className="font-mono text-sm font-semibold text-white">{route.distance_km} km</p>
              </div>
              <div className="rounded-lg bg-slate-950/60 p-2.5">
                <span className="text-slate-500">Est. Time</span>
                <p className="font-mono text-sm font-semibold text-white">{route.estimated_time_min} min</p>
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-slate-500">
                <Navigation className="h-3 w-3" /> Waypoints
              </p>
              <p className="text-xs text-slate-300">{route.waypoints.join(' → ')}</p>
            </div>
            <p className="mt-3 text-xs text-slate-400">Status: {route.status}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
