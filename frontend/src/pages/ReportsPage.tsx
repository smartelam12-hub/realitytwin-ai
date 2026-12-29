import React, { useEffect, useMemo, useState } from 'react';
import { Download, FileJson, FileSpreadsheet, FileText, Printer } from 'lucide-react';
import type { DashboardData } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';
import { computeDynamicZone, getRoadStatus, rainfallToWaterLevelM, ROAD_SEGMENTS } from '../utils/cityModel';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface MetricsSummary {
  trained: boolean;
  data_source?: string;
  best_model?: string;
  models?: Array<{
    model_name: string;
    accuracy: number;
    precision_macro: number;
    recall_macro: number;
    f1_macro: number;
  }>;
}

export const ReportsPage: React.FC<{ data: DashboardData }> = ({ data }) => {
  const [rainfallMm, setRainfallMm] = useState(120);
  const [durationHours, setDurationHours] = useState(3);
  const [metrics, setMetrics] = useState<MetricsSummary | null>(null);

  useEffect(() => {
    void fetch(`${API_BASE}/api/ai/metrics`)
      .then((r) => (r.ok ? r.json() : null))
      .then((m) => setMetrics(m))
      .catch(() => setMetrics(null));
  }, []);

  const evaluatedZones = useMemo(
    () => data.zones.map((z) => computeDynamicZone(z, rainfallMm, durationHours)),
    [data.zones, rainfallMm, durationHours]
  );

  const roadResults = useMemo(
    () => ROAD_SEGMENTS.map((r) => ({ ...r, ...getRoadStatus(r, rainfallMm) })),
    [rainfallMm]
  );

  const waterLevelM = rainfallToWaterLevelM(rainfallMm);
  const generatedAt = new Date().toLocaleString();

  const exportCsv = () => {
    const headers = ['zone_code', 'zone_name', 'elevation_m', 'drainage_capacity_pct', 'rainfall_mm', 'risk_score', 'risk_category'];
    const rows = evaluatedZones.map((z) =>
      [z.zone_code, `"${z.zone_name}"`, z.elevation, z.drainage_capacity, rainfallMm, z.risk_score, z.risk_category].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `realitytwin_report_${rainfallMm}mm.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportJson = () => {
    const payload = {
      project: 'RealityTwin AI',
      city: data.city.city_name,
      generated_at: new Date().toISOString(),
      scenario: { rainfall_mm: rainfallMm, duration_hours: durationHours, estimated_water_level_m: waterLevelM },
      data_source: metrics?.trained ? metrics.data_source : 'synthetic_demo',
      zones: evaluatedZones,
      roads: roadResults,
      ml_evaluation: metrics,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `realitytwin_report_${rainfallMm}mm.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 print:hidden sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
            Phase 7 — Research Reporting &amp; Export
          </span>
          <h1 className="font-display mt-1.5 flex items-center gap-2 text-2xl font-bold text-white">
            <FileText className="h-6 w-6 text-cyan-400" /> Reports Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Generate printable PDF briefings, CSV datasets, and JSON snapshots for thesis documentation and live demos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-400" /> Export CSV
          </button>
          <button
            type="button"
            onClick={exportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <FileJson className="h-3.5 w-3.5 text-blue-400" /> Export JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 hover:brightness-110"
          >
            <Printer className="h-3.5 w-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      {/* Scenario Selector (hidden on print) */}
      <div className="glass-panel flex flex-wrap items-center gap-6 rounded-xl px-5 py-3.5 print:hidden">
        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-300">Report Rainfall</span>
          <input type="range" min={20} max={200} value={rainfallMm} onChange={(e) => setRainfallMm(Number(e.target.value))} className="w-36 accent-cyan-400" />
          <span className="font-mono text-cyan-300">{rainfallMm} mm</span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="text-slate-300">Duration</span>
          <input type="range" min={1} max={10} step={0.5} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className="w-28 accent-blue-400" />
          <span className="font-mono text-blue-300">{durationHours} hr</span>
        </div>
      </div>

      {/* Printable Report Preview */}
      <div className="glass-panel space-y-6 rounded-xl p-6 print:border-0 print:bg-white print:text-black">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4 print:border-slate-300">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-cyan-400 print:text-cyan-700">
              RealityTwin AI — Simulation Briefing
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-white print:text-black">
              {data.city.city_name} Urban Flood Risk Assessment
            </h2>
            <p className="mt-1 text-xs text-slate-400 print:text-slate-600">
              Generated: {generatedAt} · Rainfall: {rainfallMm} mm / {durationHours} hr · Est. Water Level: {waterLevelM.toFixed(2)} m
            </p>
          </div>
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] text-amber-200 print:border-slate-400 print:bg-slate-100 print:text-slate-800">
            <Download className="mr-1 inline h-3.5 w-3.5" />
            Research Prototype
          </div>
        </div>

        {/* Zone table */}
        <div>
          <h3 className="font-display mb-3 text-sm font-semibold text-white print:text-black">1. Zone Risk Assessment</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400 print:border-slate-300 print:text-slate-600">
                  <th className="pb-2 pr-3">Zone</th>
                  <th className="pb-2 pr-3">Elevation</th>
                  <th className="pb-2 pr-3">Drainage</th>
                  <th className="pb-2 pr-3">Population</th>
                  <th className="pb-2">Risk Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 print:divide-slate-200">
                {evaluatedZones.map((z) => (
                  <tr key={z.id}>
                    <td className="py-2 pr-3 font-medium text-white print:text-black">{z.zone_name}</td>
                    <td className="py-2 pr-3 font-mono text-slate-300 print:text-slate-700">{z.elevation} m</td>
                    <td className="py-2 pr-3 font-mono text-slate-300 print:text-slate-700">{z.drainage_capacity}%</td>
                    <td className="py-2 pr-3 font-mono text-slate-300 print:text-slate-700">{z.population_est.toLocaleString()}</td>
                    <td className="py-2"><RiskBadge category={z.risk_category} score={z.risk_score} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Road Impact */}
        <div>
          <h3 className="font-display mb-3 text-sm font-semibold text-white print:text-black">2. Arterial Road Impact</h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {roadResults.map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-xs print:border-slate-300 print:bg-white">
                <span className="text-slate-200 print:text-black">{r.name}</span>
                <span className={`font-mono font-semibold ${r.status === 'Flooded' ? 'text-rose-400' : r.status === 'Caution' ? 'text-amber-300' : 'text-emerald-400'}`}>
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ML Metrics */}
        <div>
          <h3 className="font-display mb-2 text-sm font-semibold text-white print:text-black">3. AI Model Evaluation Summary</h3>
          {metrics?.trained && metrics.models ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                    <th className="pb-2 pr-3">Model</th>
                    <th className="pb-2 pr-3">Accuracy</th>
                    <th className="pb-2 pr-3">Precision</th>
                    <th className="pb-2 pr-3">Recall</th>
                    <th className="pb-2">F1-Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {metrics.models.map((m) => (
                    <tr key={m.model_name}>
                      <td className="py-2 pr-3 font-medium text-white print:text-black">{m.model_name}</td>
                      <td className="py-2 pr-3 font-mono text-cyan-300">{(m.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2 pr-3 font-mono">{(m.precision_macro * 100).toFixed(2)}%</td>
                      <td className="py-2 pr-3 font-mono">{(m.recall_macro * 100).toFixed(2)}%</td>
                      <td className="py-2 font-mono text-emerald-300">{(m.f1_macro * 100).toFixed(2)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-slate-400 print:text-slate-600">
              Models have not been trained yet. Run <code>python ai_engine/training/train_models.py</code> to attach held-out evaluation metrics.
            </p>
          )}
        </div>

        <p className="border-t border-slate-800 pt-3 text-[11px] text-slate-500 print:border-slate-300 print:text-slate-600">
          Disclaimer: Outputs from synthetic demo scenarios are intended for M.Sc. research evaluation and software demonstration only — not official flood advisories.
        </p>
      </div>
    </div>
  );
};
