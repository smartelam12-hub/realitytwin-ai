import React, { useMemo, useState } from 'react';
import {
  Camera,
  CloudRain,
  Compass,
  Droplets,
  Layers,
  MapPin,
  Route,
  AlertTriangle,
} from 'lucide-react';
import type { Zone } from '../types';
import { CityScene3D } from '../components/digital-twin/CityScene3D';
import { GoogleMap3D } from '../components/digital-twin/GoogleMap3D';
import { Cesium3DTilesView } from '../components/digital-twin/Cesium3DTilesView';
import { RiskBadge } from '../components/dashboard/RiskBadge';
import {
  CAMERA_PRESETS,
  type CameraPresetKey,
  computeDynamicZone,
  DEFAULT_LAYERS,
  getRoadStatus,
  type LayerVisibility,
  rainfallToWaterLevelM,
  ROAD_SEGMENTS,
} from '../utils/cityModel';

const LAYER_LABELS: Array<{ key: keyof LayerVisibility; label: string }> = [
  { key: 'buildings', label: 'Buildings' },
  { key: 'riskPads', label: 'Risk Zones' },
  { key: 'roads', label: 'Road Status' },
  { key: 'drainage', label: 'Drainage' },
  { key: 'rain', label: 'Rain FX' },
  { key: 'labels', label: '3D Labels' },
  { key: 'safeRoute', label: 'Safe Route' },
  { key: 'wireframe', label: 'Terrain Wire' },
];

export const DigitalTwinPage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const [selectedCode, setSelectedCode] = useState<string>(zones[0]?.zone_code || 'ZONE-A');
  const [rainfallMm, setRainfallMm] = useState(120);
  const [durationHours, setDurationHours] = useState(3);
  const [layers, setLayers] = useState<LayerVisibility>(DEFAULT_LAYERS);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey | null>('overview');
  const [viewMode, setViewMode] = useState<'cesium3d' | 'google3d' | 'threejs'>('cesium3d');

  const dynamicZones = useMemo(
    () => zones.map((z) => computeDynamicZone(z, rainfallMm, durationHours)),
    [zones, rainfallMm, durationHours]
  );

  const selectedZone = useMemo(
    () => dynamicZones.find((z) => z.zone_code === selectedCode) || dynamicZones[0] || null,
    [dynamicZones, selectedCode]
  );

  const roadStatuses = useMemo(
    () => ROAD_SEGMENTS.map((r) => ({ road: r, ...getRoadStatus(r, rainfallMm) })),
    [rainfallMm]
  );

  const floodedRoadCount = roadStatuses.filter((r) => r.status === 'Flooded').length;
  const cautionRoadCount = roadStatuses.filter((r) => r.status === 'Caution').length;
  const waterLevelM = rainfallToWaterLevelM(rainfallMm);

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-5">
      {/* Header + Rainfall Controls */}
      <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-end">
        <div>
          <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
            Phase 2 — Enhanced 3D Digital Twin
          </span>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-white">3D Digital Twin Engine</h1>
          <p className="mt-1 text-sm text-slate-400">
            Elevation heightfield, flood-reactive road segments, drainage network, rain particles, and live zone risk scoring.
          </p>
        </div>

        <div className="glass-panel flex flex-wrap items-center gap-4 rounded-xl px-4 py-2.5">
          <div className="flex items-center gap-2.5">
            <CloudRain className="h-4 w-4 text-cyan-400" />
            <label className="text-xs text-slate-300">Rainfall</label>
            <input
              type="range"
              min={0}
              max={200}
              value={rainfallMm}
              onChange={(e) => setRainfallMm(Number(e.target.value))}
              className="w-28 accent-cyan-400"
            />
            <span className="w-14 text-right font-mono text-xs text-cyan-300">{rainfallMm} mm</span>
          </div>
          <div className="flex items-center gap-2 border-l border-slate-700/70 pl-4">
            <label className="text-xs text-slate-300">Duration</label>
            <input
              type="range"
              min={1}
              max={8}
              step={0.5}
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-20 accent-blue-400"
            />
            <span className="w-10 text-right font-mono text-xs text-blue-300">{durationHours}h</span>
          </div>
        </div>
      </div>

      {/* Layer toggles & Camera Presets */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="glass-panel flex flex-wrap items-center gap-1.5 rounded-xl p-2">
          <span className="flex items-center gap-1 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-cyan-400" /> Layers
          </span>
          {LAYER_LABELS.map(({ key, label }) => {
            const active = layers[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleLayer(key)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                    : 'border-slate-800 bg-slate-950/60 text-slate-500 hover:text-slate-300'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <div className="glass-panel flex flex-wrap items-center gap-1.5 rounded-xl p-2">
          <button
            type="button"
            onClick={() => setViewMode('cesium3d')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              viewMode === 'cesium3d'
                ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
            }`}
          >
            Cesium 3D Tiles
          </button>
          <button
            type="button"
            onClick={() => setViewMode('google3d')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              viewMode === 'google3d'
                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
            }`}
          >
            Google 3D Map
          </button>
          <button
            type="button"
            onClick={() => setViewMode('threejs')}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              viewMode === 'threejs'
                ? 'border-cyan-500/50 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
            }`}
          >
            3D City Twin
          </button>
          <span className="mx-1 h-4 w-px bg-slate-800" />
          <span className="flex items-center gap-1 px-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <Camera className="h-3.5 w-3.5 text-blue-400" /> View
          </span>
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCameraPreset(key)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                cameraPreset === key
                  ? 'border-blue-500/50 bg-blue-500/20 text-blue-100'
                  : 'border-slate-800 bg-slate-950/60 text-slate-400 hover:text-white'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
        </div>
      </div>

      {/* Main 3D Viewport + Side Inspector */}
      <div className="grid gap-5 xl:grid-cols-4">
        <div className="glass-panel rounded-xl p-3 xl:col-span-3">
          {viewMode === 'cesium3d' ? (
            <Cesium3DTilesView
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              rainEnabled={layers.rain}
              cameraPreset={cameraPreset}
              heightClass="h-[540px]"
            />
          ) : viewMode === 'threejs' ? (
            <CityScene3D
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              heightClass="h-[540px]"
              layers={layers}
              cameraPreset={cameraPreset}
            />
          ) : (
            <GoogleMap3D
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              rainEnabled={layers.rain}
              showRiskPads={layers.riskPads}
              cameraPreset={cameraPreset}
              heightClass="h-[540px]"
            />
          )}
          <div className="mt-3 grid grid-cols-2 gap-3 px-1 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="text-[11px] text-slate-500">Est. Water Level</span>
              <p className="font-mono text-sm font-semibold text-cyan-300">{waterLevelM.toFixed(2)} m</p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="text-[11px] text-slate-500">Flooded Roads</span>
              <p className={`font-mono text-sm font-semibold ${floodedRoadCount > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                {floodedRoadCount} / {roadStatuses.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="text-[11px] text-slate-500">Caution Corridors</span>
              <p className="font-mono text-sm font-semibold text-amber-300">{cautionRoadCount}</p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2">
              <span className="text-[11px] text-slate-500">Evacuation Route</span>
              <p className="font-mono text-sm font-semibold text-emerald-400">Highland Bypass</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {/* Zones list */}
          <div className="glass-panel rounded-xl p-4">
            <h2 className="font-display text-sm font-semibold text-white">Live Zone Risk</h2>
            <div className="mt-3 space-y-2">
              {dynamicZones.map((z) => {
                const active = selectedZone?.zone_code === z.zone_code;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedCode(z.zone_code)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-cyan-500/50 bg-cyan-500/10 text-white'
                        : 'border-slate-800 bg-slate-900/50 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-medium">{z.zone_code}</span>
                    <RiskBadge category={z.risk_category} score={z.risk_score} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zone inspector */}
          {selectedZone && (
            <div className="glass-panel rounded-xl p-4">
              <p className="text-[11px] uppercase tracking-wider text-cyan-400">{selectedZone.zone_code}</p>
              <h3 className="font-display text-base font-semibold text-white">{selectedZone.zone_name}</h3>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400"><MapPin className="h-3.5 w-3.5" />Land Cover</dt>
                  <dd className="capitalize text-slate-200">{selectedZone.land_cover.replace('_', ' ')}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400"><Compass className="h-3.5 w-3.5" />Elevation / Slope</dt>
                  <dd className="font-mono text-slate-200">{selectedZone.elevation}m / {selectedZone.slope_deg}°</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400"><Droplets className="h-3.5 w-3.5" />Drainage Cap.</dt>
                  <dd className="font-mono text-cyan-300">{selectedZone.drainage_capacity}%</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Water Distance</dt>
                  <dd className="font-mono text-slate-200">{selectedZone.distance_to_water_m} m</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-400">Est. Population</dt>
                  <dd className="font-mono text-slate-200">{selectedZone.population_est.toLocaleString()}</dd>
                </div>
              </dl>
            </div>
          )}

          {/* Road segment status list */}
          <div className="glass-panel rounded-xl p-4">
            <h2 className="font-display flex items-center gap-1.5 text-sm font-semibold text-white">
              <Route className="h-4 w-4 text-cyan-400" /> Road Segment Status
            </h2>
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1">
              {roadStatuses.map(({ road, status, marginM }) => (
                <div
                  key={road.id}
                  className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-slate-950/60 px-2.5 py-2 text-[11px]"
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate font-medium text-slate-200">{road.name}</p>
                    <p className="font-mono text-slate-500">
                      Elev {road.elevationM}m · {marginM >= 0 ? `+${marginM}m` : `${marginM}m`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2 py-0.5 font-medium ${
                      status === 'Flooded'
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                        : status === 'Caution'
                        ? 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                        : 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] text-slate-500">
              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-400" />
              Illustrative terrain-based preview using synthetic demo elevations.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
