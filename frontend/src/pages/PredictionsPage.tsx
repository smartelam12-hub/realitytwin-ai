import React, { useEffect, useState } from 'react';
import { BrainCircuit, CheckCircle2, Info, Loader2, Play, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Prediction, Zone } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';
import { classifyRisk } from '../services/api';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

interface ModelReport {
  model_name: string;
  accuracy: number;
  precision_macro: number;
  recall_macro: number;
  f1_macro: number;
  confusion_matrix: number[][];
  feature_importance: Record<string, number>;
}

interface MetricsPayload {
  trained: boolean;
  trained_at?: string;
  data_source: string;
  labels: string[];
  training_samples?: number;
  test_samples?: number;
  best_model?: string;
  models: ModelReport[];
  disclaimer: string;
}

const DEFAULT_FEATURE_IMPORTANCE = [
  { feature: 'rainfall_mm', weight: 34 },
  { feature: 'elevation', weight: 22 },
  { feature: 'drainage_capacity', weight: 16 },
  { feature: 'duration_hours', weight: 13 },
  { feature: 'distance_to_water_m', weight: 10 },
  { feature: 'slope_deg', weight: 5 },
];

export const PredictionsPage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const [metrics, setMetrics] = useState<MetricsPayload | null>(null);
  const [training, setTraining] = useState(false);
  const [trainError, setTrainError] = useState<string | null>(null);

  // Interactive Predictor State
  const [rainfallMm, setRainfallMm] = useState(120);
  const [durationHours, setDurationHours] = useState(3);
  const [elevation, setElevation] = useState(4.2);
  const [slopeDeg, setSlopeDeg] = useState(1.1);
  const [drainageCapacity, setDrainageCapacity] = useState(42);
  const [distanceToWaterM, setDistanceToWaterM] = useState(140);
  const [predicting, setPredicting] = useState(false);
  const [prediction, setPrediction] = useState<Prediction | null>(null);

  const loadMetrics = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/ai/metrics`);
      if (res.ok) setMetrics((await res.json()) as MetricsPayload);
    } catch {
      setMetrics({
        trained: false,
        data_source: 'offline',
        labels: ['Low', 'Moderate', 'High', 'Critical'],
        models: [],
        disclaimer: 'Backend API offline — start FastAPI to load or train ML models.',
      });
    }
  };

  useEffect(() => {
    void loadMetrics();
  }, []);

  const handleTrain = async () => {
    setTraining(true);
    setTrainError(null);
    try {
      const res = await fetch(`${API_BASE}/api/ai/train`, { method: 'POST' });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Training failed' }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as MetricsPayload;
      setMetrics(data);
    } catch (err) {
      setTrainError(err instanceof Error ? err.message : 'Unable to trigger training');
    } finally {
      setTraining(false);
    }
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setPredicting(true);
    try {
      const res = await fetch(`${API_BASE}/api/ai/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rainfall_mm: rainfallMm,
          duration_hours: durationHours,
          elevation,
          slope_deg: slopeDeg,
          drainage_capacity: drainageCapacity,
          distance_to_water_m: distanceToWaterM,
        }),
      });
      if (res.ok) {
        setPrediction((await res.json()) as Prediction);
        return;
      }
      throw new Error('offline');
    } catch {
      // Honest offline fallback
      const intensity = rainfallMm / Math.max(durationHours, 0.5);
      const score = Math.min(
        98,
        Math.max(
          5,
          Number(
            (
              Math.min(1, rainfallMm / 180) * 38 +
              Math.min(1, intensity / 60) * 14 +
              Math.max(0, (20 - elevation) / 20) * 20 +
              Math.max(0, (100 - drainageCapacity) / 100) * 14 +
              Math.max(0, (2000 - distanceToWaterM) / 2000) * 10 +
              Math.max(0, (6 - slopeDeg) / 6) * 4
            ).toFixed(1)
          )
        )
      );
      setPrediction({
        risk_score: score,
        risk_category: classifyRisk(score),
        estimated_water_depth_m: Number(Math.min(2.4, Math.max(0, ((score - 25) / 100) * (rainfallMm / 110) * 1.15)).toFixed(2)),
        model_name: 'heuristic_demo_baseline',
        model_version: '0.1.0-offline',
        data_source: 'synthetic_demo_offline',
        disclaimer: 'Client-side fallback while FastAPI backend is unreachable.',
        feature_importance: {
          rainfall_mm: 0.34,
          elevation: 0.22,
          drainage_capacity: 0.16,
          duration_hours: 0.13,
          distance_to_water_m: 0.1,
          slope_deg: 0.05,
        },
        recommended_actions:
          score >= 60
            ? ['Issue low-lying road advisory.', 'Pre-stage drainage pumps.']
            : ['Maintain routine monitoring.'],
      });
    } finally {
      setPredicting(false);
    }
  };

  const bestReport = metrics?.models.find((m) => m.model_name === metrics.best_model) || metrics?.models[0];

  const chartData = bestReport
    ? Object.entries(bestReport.feature_importance)
        .map(([feature, val]) => ({ feature, weight: Number((val * 100).toFixed(1)) }))
        .sort((a, b) => b.weight - a.weight)
    : DEFAULT_FEATURE_IMPORTANCE;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
            Phase 4 — AI Prediction &amp; Evaluation Engine
          </span>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-white">AI Prediction Center</h1>
          <p className="mt-1 text-sm text-slate-400">
            Train &amp; compare Random Forest vs XGBoost, inspect real held-out evaluation metrics, and run live zone risk predictions.
          </p>
        </div>
        <button
          type="button"
          onClick={handleTrain}
          disabled={training}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-cyan-500/20 transition hover:brightness-110 disabled:opacity-60"
        >
          {training ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {training ? 'Training RF & XGBoost...' : metrics?.trained ? 'Retrain Models' : 'Train Models Now'}
        </button>
      </div>

      {/* Integrity Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 text-xs text-cyan-100/90">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
        <p>
          <strong>Research Integrity:</strong> {metrics?.disclaimer || 'Loading model status...'}
        </p>
      </div>

      {trainError && (
        <div className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {trainError}
        </div>
      )}

      {/* Interactive Predictor + Result */}
      <div className="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handlePredict} className="glass-panel space-y-4 rounded-xl p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-white">
              <BrainCircuit className="h-5 w-5 text-cyan-400" /> Interactive Flood Risk Predictor
            </h2>
            <span className="font-mono text-[11px] text-slate-400">
              {metrics?.trained ? `Active: ${metrics.best_model}` : 'Active: Baseline'}
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Rainfall (mm)</span><span className="font-mono text-cyan-300">{rainfallMm}</span></div>
              <input type="range" min={5} max={240} value={rainfallMm} onChange={(e) => setRainfallMm(Number(e.target.value))} className="w-full accent-cyan-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Duration (hr)</span><span className="font-mono text-cyan-300">{durationHours}</span></div>
              <input type="range" min={0.5} max={12} step={0.5} value={durationHours} onChange={(e) => setDurationHours(Number(e.target.value))} className="w-full accent-cyan-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Elevation (m)</span><span className="font-mono text-blue-300">{elevation}</span></div>
              <input type="range" min={1.5} max={24} step={0.5} value={elevation} onChange={(e) => setElevation(Number(e.target.value))} className="w-full accent-blue-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Terrain Slope (°)</span><span className="font-mono text-blue-300">{slopeDeg}</span></div>
              <input type="range" min={0.2} max={8} step={0.2} value={slopeDeg} onChange={(e) => setSlopeDeg(Number(e.target.value))} className="w-full accent-blue-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Drainage Capacity (%)</span><span className="font-mono text-emerald-300">{drainageCapacity}</span></div>
              <input type="range" min={20} max={95} value={drainageCapacity} onChange={(e) => setDrainageCapacity(Number(e.target.value))} className="w-full accent-emerald-400" />
            </div>
            <div>
              <div className="mb-1 flex justify-between text-xs"><span className="text-slate-300">Distance to Water (m)</span><span className="font-mono text-emerald-300">{distanceToWaterM}</span></div>
              <input type="range" min={50} max={2500} step={50} value={distanceToWaterM} onChange={(e) => setDistanceToWaterM(Number(e.target.value))} className="w-full accent-emerald-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={predicting}
            className="inline-flex items-center gap-2 rounded-lg bg-cyan-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60"
          >
            {predicting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            Predict Risk
          </button>
        </form>

        <div className="glass-panel flex flex-col justify-between rounded-xl p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-white">Prediction Output</h2>
            {!prediction ? (
              <p className="mt-6 text-xs text-slate-400">Adjust feature sliders and click <span className="text-cyan-300">Predict Risk</span> to run inference.</p>
            ) : (
              <div className="mt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-display text-4xl font-bold text-white">{prediction.risk_score.toFixed(1)}</span>
                  <RiskBadge category={prediction.risk_category} />
                </div>
                <div className="space-y-1.5 border-t border-slate-800 pt-3 text-xs">
                  <div className="flex justify-between"><span className="text-slate-400">Model</span><span className="font-mono text-cyan-300">{prediction.model_name}</span></div>
                  <div className="flex justify-between"><span className="text-slate-400">Est. Depth</span><span className="font-mono text-slate-200">{prediction.estimated_water_depth_m} m</span></div>
                </div>
                <ul className="space-y-1 text-[11px] text-slate-300">
                  {prediction.recommended_actions.map((a, i) => (
                    <li key={i} className="flex items-start gap-1.5"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />{a}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Model Comparison & Feature Importance */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 text-base font-semibold text-white">
            {metrics?.trained ? `Feature Importance (${bestReport?.model_name})` : 'Baseline Factor Weights (%)'}
          </h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#64748b" tick={{ fontSize: 11 }} />
                <YAxis dataKey="feature" type="category" width={135} stroke="#94a3b8" tick={{ fontSize: 11 }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="weight" name="Importance (%)" fill="#22d3ee" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-panel rounded-xl p-5">
          <h2 className="font-display mb-4 text-base font-semibold text-white">Random Forest vs XGBoost Evaluation</h2>
          {!metrics?.trained ? (
            <div className="space-y-3 rounded-lg border border-slate-800 bg-slate-950/60 p-4 text-xs text-slate-300">
              <p>No trained model artifacts yet. Run in <code className="font-mono text-cyan-300">backend/</code> venv or click <strong>Train Models Now</strong> above:</p>
              <pre className="overflow-x-auto rounded bg-slate-900 p-2.5 font-mono text-[11px] text-cyan-200">
                python ai_engine/training/train_models.py
              </pre>
            </div>
          ) : (
            <div className="space-y-4">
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
                        <td className="py-2.5 pr-3 font-medium text-white">
                          {m.model_name}
                          {m.model_name === metrics.best_model && (
                            <span className="ml-1.5 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">BEST</span>
                          )}
                        </td>
                        <td className="py-2.5 pr-3 font-mono text-cyan-300">{(m.accuracy * 100).toFixed(2)}%</td>
                        <td className="py-2.5 pr-3 font-mono text-slate-200">{(m.precision_macro * 100).toFixed(2)}%</td>
                        <td className="py-2.5 pr-3 font-mono text-slate-200">{(m.recall_macro * 100).toFixed(2)}%</td>
                        <td className="py-2.5 font-mono text-emerald-300">{(m.f1_macro * 100).toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {bestReport && (
                <div>
                  <p className="mb-2 text-[11px] uppercase tracking-wider text-slate-400">
                    Confusion Matrix ({bestReport.model_name} · Test n={metrics.test_samples})
                  </p>
                  <div className="grid grid-cols-5 gap-1 text-center font-mono text-[11px]">
                    <div />
                    {metrics.labels.map((l) => (
                      <div key={`col-${l}`} className="py-1 text-slate-400">{l.slice(0, 3)}</div>
                    ))}
                    {bestReport.confusion_matrix.map((row, ri) => (
                      <React.Fragment key={`row-${ri}`}>
                        <div className="py-1 text-right pr-2 text-slate-400">{metrics.labels[ri].slice(0, 3)}</div>
                        {row.map((val, ci) => (
                          <div
                            key={`cell-${ri}-${ci}`}
                            className={`rounded py-1.5 ${
                              ri === ci
                                ? 'border border-cyan-500/40 bg-cyan-500/20 text-cyan-100'
                                : val > 0
                                ? 'bg-amber-500/15 text-amber-200'
                                : 'bg-slate-900/60 text-slate-500'
                            }`}
                          >
                            {val}
                          </div>
                        ))}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Zone risk summary */}
      <div className="glass-panel rounded-xl p-5">
        <h2 className="font-display mb-3 text-base font-semibold text-white">Zone Risk Classification</h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {zones.map((z) => (
            <div key={z.id} className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-4 py-3">
              <div>
                <p className="text-sm font-medium text-white">{z.zone_name}</p>
                <p className="text-xs text-slate-400">Elev {z.elevation}m · Drainage {z.drainage_capacity}%</p>
              </div>
              <RiskBadge category={z.risk_category} score={z.risk_score} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
