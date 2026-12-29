import React, { useState } from 'react';
import { Play, Loader2, AlertCircle } from 'lucide-react';
import { createAndRunSimulation } from '../services/api';
import type { SimulationRun } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';

export const SimulationPage: React.FC = () => {
  const [name, setName] = useState('Heavy Monsoon Test');
  const [rainfallMm, setRainfallMm] = useState(120);
  const [durationHours, setDurationHours] = useState(3);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimulationRun | null>(null);

  const handleRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await createAndRunSimulation({
        scenario_name: name,
        rainfall_mm: rainfallMm,
        duration_hours: durationHours,
      });
      setResult(res);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Simulation Laboratory</h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure rainfall intensity and duration to evaluate predicted zone risk across MetroTwin Demo City.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleRun} className="glass-panel space-y-5 rounded-xl p-5">
          <h2 className="font-display text-base font-semibold text-white">Scenario Configuration</h2>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Scenario Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-2 text-sm text-white outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Rainfall Volume</span>
              <span className="font-mono text-cyan-300">{rainfallMm} mm</span>
            </div>
            <input
              type="range"
              min={15}
              max={250}
              value={rainfallMm}
              onChange={(e) => setRainfallMm(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-slate-300">Duration</span>
              <span className="font-mono text-cyan-300">{durationHours} hr</span>
            </div>
            <input
              type="range"
              min={1}
              max={12}
              step={0.5}
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-full accent-blue-400"
            />
          </div>

          <button
            type="submit"
            disabled={running}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {running ? 'Running Simulation...' : 'Execute Simulation'}
          </button>

          <p className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-500">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
            Phase 1 executes a transparent heuristic baseline. Trained Random Forest &amp; XGBoost models plug in during Phase 4.
          </p>
        </form>

        <div className="glass-panel rounded-xl p-5 lg:col-span-2">
          <h2 className="font-display text-base font-semibold text-white">Simulation Output</h2>
          {!result ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-sm text-slate-400">
              <p>Configure a rainfall scenario and click <span className="text-cyan-300">Execute Simulation</span>.</p>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-500">Overall Risk</p>
                  <div className="mt-1"><RiskBadge category={result.overall_risk} /></div>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-500">Affected Zones</p>
                  <p className="font-display mt-1 text-xl font-bold text-white">{result.affected_zone_count}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-500">Est. Roads Impacted</p>
                  <p className="font-display mt-1 text-xl font-bold text-white">{result.estimated_roads_affected}</p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3">
                  <p className="text-[11px] text-slate-500">Data Mode</p>
                  <p className="mt-1 font-mono text-xs text-amber-300">{result.data_source}</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                      <th className="pb-2 pr-3">Zone</th>
                      <th className="pb-2 pr-3">Risk</th>
                      <th className="pb-2 pr-3">Est. Depth</th>
                      <th className="pb-2">Primary Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {result.predictions.map((p) => (
                      <tr key={p.zone_id || p.zone_name}>
                        <td className="py-2.5 pr-3 font-medium text-slate-100">{p.zone_name}</td>
                        <td className="py-2.5 pr-3"><RiskBadge category={p.risk_category} score={p.risk_score} /></td>
                        <td className="py-2.5 pr-3 font-mono text-cyan-300">{p.estimated_water_depth_m} m</td>
                        <td className="py-2.5 text-slate-400">{p.recommended_actions[0]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
