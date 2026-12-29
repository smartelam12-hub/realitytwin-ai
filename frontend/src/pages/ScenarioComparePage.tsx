import React, { useEffect, useMemo, useState } from 'react';
import { GitCompareArrows, Pause, Play, RotateCcw } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Zone } from '../types';
import { CityScene3D } from '../components/digital-twin/CityScene3D';
import { RiskBadge } from '../components/dashboard/RiskBadge';
import {
  computeDynamicZone,
  DEFAULT_LAYERS,
  getRoadStatus,
  rainfallToWaterLevelM,
  ROAD_SEGMENTS,
} from '../utils/cityModel';

interface ScenarioConfig {
  label: string;
  rainfallMm: number;
  durationHours: number;
}

const PRESETS: ScenarioConfig[] = [
  { label: 'Moderate Shower', rainfallMm: 65, durationHours: 2 },
  { label: 'Heavy Monsoon', rainfallMm: 120, durationHours: 3 },
  { label: 'Extreme Cloudburst', rainfallMm: 185, durationHours: 4 },
];

export const ScenarioComparePage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const [scenarioA, setScenarioA] = useState<ScenarioConfig>(PRESETS[0]);
  const [scenarioB, setScenarioB] = useState<ScenarioConfig>(PRESETS[1]);

  // Time-step replay state (0..100% progress over Scenario B duration)
  const [playing, setPlaying] = useState(false);
  const [stepPct, setStepPct] = useState(50);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setStepPct((prev) => {
        if (prev >= 100) {
          setPlaying(false);
          return 100;
        }
        return Math.min(100, prev + 10);
      });
    }, 850);
    return () => window.clearInterval(id);
  }, [playing]);

  const zonesA = useMemo(
    () => zones.map((z) => computeDynamicZone(z, scenarioA.rainfallMm, scenarioA.durationHours)),
    [zones, scenarioA]
  );
  const zonesB = useMemo(
    () => zones.map((z) => computeDynamicZone(z, scenarioB.rainfallMm, scenarioB.durationHours)),
    [zones, scenarioB]
  );

  const replayRainfall = Math.round((scenarioB.rainfallMm * stepPct) / 100);
  const replayZones = useMemo(
    () => zones.map((z) => computeDynamicZone(z, replayRainfall, scenarioB.durationHours)),
    [zones, replayRainfall, scenarioB.durationHours]
  );

  const floodedA = ROAD_SEGMENTS.filter((r) => getRoadStatus(r, scenarioA.rainfallMm).status === 'Flooded').length;
  const floodedB = ROAD_SEGMENTS.filter((r) => getRoadStatus(r, scenarioB.rainfallMm).status === 'Flooded').length;
  const highRiskA = zonesA.filter((z) => z.risk_score >= 60).length;
  const highRiskB = zonesB.filter((z) => z.risk_score >= 60).length;
  const maxA = Math.max(...zonesA.map((z) => z.risk_score), 0);
  const maxB = Math.max(...zonesB.map((z) => z.risk_score), 0);
  const waterA = rainfallToWaterLevelM(scenarioA.rainfallMm);
  const waterB = rainfallToWaterLevelM(scenarioB.rainfallMm);

  const barData = zones.map((z, idx) => ({
    zone: z.zone_code,
    scenarioA: zonesA[idx].risk_score,
    scenarioB: zonesB[idx].risk_score,
  }));

  const timelineData = useMemo(() => {
    const steps = 7;
    return Array.from({ length: steps }, (_, i) => {
      const frac = i / (steps - 1);
      const mins = Math.round(frac * scenarioB.durationHours * 60);
      const rain = Math.round(frac * scenarioB.rainfallMm);
      return {
        label: `T+${mins}m`,
        rainfall: rain,
        waterLevel: rainfallToWaterLevelM(rain),
      };
    });
  }, [scenarioB]);

  const elapsedMins = Math.round((stepPct / 100) * scenarioB.durationHours * 60);

  return (
    <div className="space-y-6">
      <div>
        <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
          Phase 5 — Dynamic Simulation &amp; What-If Laboratory
        </span>
        <h1 className="font-display mt-1.5 flex items-center gap-2 text-2xl font-bold text-white">
          <GitCompareArrows className="h-6 w-6 text-cyan-400" />
          Scenario Comparison &amp; Flood Replay
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Compare two rainfall scenarios side-by-side and replay time-step water progression in the 3D Digital Twin.
        </p>
      </div>

      {/* Scenario A vs B Config */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass-panel space-y-3 rounded-xl border-cyan-500/25 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">Scenario A — Baseline</span>
            <div className="flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={`a-${p.label}`}
                  type="button"
                  onClick={() => setScenarioA(p)}
                  className="rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-300 hover:border-cyan-400"
                >
                  {p.rainfallMm}mm
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="mb-1 flex justify-between"><span className="text-slate-400">Rainfall</span><span className="font-mono text-cyan-300">{scenarioA.rainfallMm} mm</span></div>
              <input type="range" min={15} max={220} value={scenarioA.rainfallMm} onChange={(e) => setScenarioA({ ...scenarioA, label: 'Custom A', rainfallMm: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between"><span className="text-slate-400">Duration</span><span className="font-mono text-cyan-300">{scenarioA.durationHours} hr</span></div>
              <input type="range" min={1} max={10} step={0.5} value={scenarioA.durationHours} onChange={(e) => setScenarioA({ ...scenarioA, label: 'Custom A', durationHours: Number(e.target.value) })} className="w-full accent-cyan-400" />
            </div>
          </div>
        </div>

        <div className="glass-panel space-y-3 rounded-xl border-rose-500/25 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-300">Scenario B — Stress Test</span>
            <div className="flex gap-1.5">
              {PRESETS.map((p) => (
                <button
                  key={`b-${p.label}`}
                  type="button"
                  onClick={() => setScenarioB(p)}
                  className="rounded border border-slate-700 px-2 py-0.5 text-[10px] text-slate-300 hover:border-rose-400"
                >
                  {p.rainfallMm}mm
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <div className="mb-1 flex justify-between"><span className="text-slate-400">Rainfall</span><span className="font-mono text-rose-300">{scenarioB.rainfallMm} mm</span></div>
              <input type="range" min={15} max={220} value={scenarioB.rainfallMm} onChange={(e) => setScenarioB({ ...scenarioB, label: 'Custom B', rainfallMm: Number(e.target.value) })} className="w-full accent-rose-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between"><span className="text-slate-400">Duration</span><span className="font-mono text-rose-300">{scenarioB.durationHours} hr</span></div>
              <input type="range" min={1} max={10} step={0.5} value={scenarioB.durationHours} onChange={(e) => setScenarioB({ ...scenarioB, label: 'Custom B', durationHours: Number(e.target.value) })} className="w-full accent-rose-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Delta KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Max Risk Score', a: maxA.toFixed(1), b: maxB.toFixed(1), delta: maxB - maxA, fmt: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(1)}` },
          { label: 'High-Risk Zones', a: `${highRiskA}`, b: `${highRiskB}`, delta: highRiskB - highRiskA, fmt: (v: number) => `${v >= 0 ? '+' : ''}${v}` },
          { label: 'Flooded Roads', a: `${floodedA}`, b: `${floodedB}`, delta: floodedB - floodedA, fmt: (v: number) => `${v >= 0 ? '+' : ''}${v}` },
          { label: 'Peak Water Level', a: `${waterA}m`, b: `${waterB}m`, delta: waterB - waterA, fmt: (v: number) => `${v >= 0 ? '+' : ''}${v.toFixed(2)}m` },
        ].map((k) => (
          <div key={k.label} className="glass-panel rounded-xl p-4">
            <p className="text-xs uppercase tracking-wider text-slate-400">{k.label}</p>
            <div className="mt-2 flex items-baseline justify-between">
              <p className="font-display text-2xl font-bold text-white">
                {k.a} <span className="text-sm font-normal text-slate-500">→</span> {k.b}
              </p>
              <span className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${k.delta > 0 ? 'bg-rose-500/15 text-rose-300' : k.delta < 0 ? 'bg-emerald-500/15 text-emerald-300' : 'bg-slate-800 text-slate-300'}`}>
                {k.fmt(k.delta)}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Grouped Bar Chart + Delta Table */}
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 text-base font-semibold text-white">Zone Risk Score Comparison</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="zone" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="scenarioA" name={`Scenario A (${scenarioA.rainfallMm}mm)`} fill="#22d3ee" radius={[6, 6, 0, 0]} />
                <Bar dataKey="scenarioB" name={`Scenario B (${scenarioB.rainfallMm}mm)`} fill="#f43f5e" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 text-base font-semibold text-white">Zone-by-Zone Delta Matrix</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                  <th className="pb-2 pr-3">Zone</th>
                  <th className="pb-2 pr-3">Scenario A</th>
                  <th className="pb-2 pr-3">Scenario B</th>
                  <th className="pb-2">Delta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {zones.map((z, idx) => {
                  const a = zonesA[idx];
                  const b = zonesB[idx];
                  const d = b.risk_score - a.risk_score;
                  return (
                    <tr key={z.id}>
                      <td className="py-2.5 pr-3 font-medium text-white">{z.zone_code}</td>
                      <td className="py-2.5 pr-3"><RiskBadge category={a.risk_category} score={a.risk_score} /></td>
                      <td className="py-2.5 pr-3"><RiskBadge category={b.risk_category} score={b.risk_score} /></td>
                      <td className={`py-2.5 font-mono font-semibold ${d > 0 ? 'text-rose-300' : d < 0 ? 'text-emerald-300' : 'text-slate-400'}`}>
                        {d >= 0 ? `+${d.toFixed(1)}` : d.toFixed(1)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Time-Step Flood Replay */}
      <div className="glass-panel rounded-xl p-5">
        <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Time-Step Flood Replay (Scenario B)
            </h2>
            <p className="text-xs text-slate-400">
              Elapsed <span className="font-mono text-cyan-300">T+{elapsedMins}m</span> · Accumulated <span className="font-mono text-cyan-300">{replayRainfall} mm</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400"
            >
              {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {playing ? 'Pause' : 'Play'}
            </button>
            <button
              type="button"
              onClick={() => { setPlaying(false); setStepPct(0); }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:border-cyan-500/40"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          value={stepPct}
          onChange={(e) => { setPlaying(false); setStepPct(Number(e.target.value)); }}
          className="mb-4 w-full accent-cyan-400"
        />

        <div className="grid gap-5 xl:grid-cols-5">
          <div className="xl:col-span-3">
            <CityScene3D
              zones={replayZones}
              selectedZoneCode={null}
              rainfallMm={replayRainfall}
              heightClass="h-[340px]"
              layers={{ ...DEFAULT_LAYERS, labels: false }}
            />
          </div>
          <div className="h-[340px] xl:col-span-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="replayRain" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="label" stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <YAxis stroke="#64748b" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Area type="monotone" dataKey="rainfall" name="Cumulative Rain (mm)" stroke="#22d3ee" fill="url(#replayRain)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
