import React, { useMemo, useState } from 'react';
import {
  Camera,
  CloudRain,
  Compass,
  Droplets,
  Globe,
  MapPin,
  Route,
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
  rainfallToWaterLevelM,
  ROAD_SEGMENTS,
} from '../utils/cityModel';

const STORM_PRESETS = [
  { label: 'Clear', mm: 0 },
  { label: 'Drizzle', mm: 30 },
  { label: 'Monsoon', mm: 115 },
  { label: 'Extreme', mm: 185 },
];

export const MapViewPage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const [rainfallMm, setRainfallMm] = useState(125);
  const [durationHours, setDurationHours] = useState(3);
  const [selectedCode, setSelectedCode] = useState<string>(zones[0]?.zone_code || 'ZONE-A');
  const [engine, setEngine] = useState<'threejs' | 'cesium3d' | 'google3d'>('threejs');
  const [cameraPreset, setCameraPreset] = useState<CameraPresetKey | null>('overview');
  const [rainEnabled, setRainEnabled] = useState(true);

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

  const floodedCount = roadStatuses.filter((r) => r.status === 'Flooded').length;
  const cautionCount = roadStatuses.filter((r) => r.status === 'Caution').length;
  const waterLevelM = rainfallToWaterLevelM(rainfallMm);

  return (
    <div className="space-y-5">
      {/* Header + Storm Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 xl:flex-row xl:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-sky-400">
            Interactive Surface Water Map
          </p>
          <h1 className="font-display mt-1 text-2xl font-bold text-white">
            3D Rain &amp; Flood Visualization
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Adjust storm intensity to watch rainfall fall and surface water rise across elevation contours, streets, and urban sectors.
          </p>
        </div>

        <div className="glass-panel flex flex-wrap items-center gap-4 rounded-xl px-4 py-3">
          <div className="flex items-center gap-2.5">
            <CloudRain className="h-4 w-4 text-sky-400" />
            <label className="text-xs font-medium text-slate-300">Rainfall</label>
            <input
              type="range"
              min={0}
              max={200}
              value={rainfallMm}
              onChange={(e) => setRainfallMm(Number(e.target.value))}
              className="w-28"
            />
            <span className="tabular-nums w-14 text-right font-mono text-xs font-semibold text-sky-300">
              {rainfallMm} mm
            </span>
          </div>

          <div className="flex items-center gap-1.5 border-l border-slate-800 pl-4">
            {STORM_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setRainfallMm(p.mm)}
                className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                  Math.abs(rainfallMm - p.mm) <= 10
                    ? 'border-sky-500/50 bg-sky-500/15 text-sky-200'
                    : 'border-slate-800 bg-[#0a0f19] text-slate-400 hover:border-slate-700 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Engine Switcher + View Presets */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="glass-panel inline-flex flex-wrap items-center gap-1 rounded-xl p-1.5">
          <span className="flex items-center gap-1.5 px-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <Globe className="h-3.5 w-3.5 text-sky-400" /> Engine
          </span>
          {[
            { id: 'threejs' as const, label: '3D Flood Terrain' },
            { id: 'cesium3d' as const, label: 'Cesium 3D Tiles' },
            { id: 'google3d' as const, label: 'Google Photorealistic 3D' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setEngine(item.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                engine === item.id
                  ? 'bg-sky-500/15 text-sky-200 ring-1 ring-inset ring-sky-500/35'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="glass-panel inline-flex flex-wrap items-center gap-1.5 rounded-xl p-1.5">
          <span className="flex items-center gap-1 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-500">
            <Camera className="h-3.5 w-3.5 text-slate-400" /> View
          </span>
          {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setCameraPreset(key)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                cameraPreset === key
                  ? 'bg-slate-800 text-white ring-1 ring-inset ring-slate-700'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {CAMERA_PRESETS[key].label}
            </button>
          ))}
          <span className="mx-1 h-4 w-px bg-slate-800" />
          <button
            type="button"
            onClick={() => setRainEnabled((v) => !v)}
            className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              rainEnabled
                ? 'bg-sky-500/15 text-sky-200 ring-1 ring-inset ring-sky-500/30'
                : 'text-slate-500 hover:text-slate-300'
            }`}
          >
            Rain FX {rainEnabled ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      {/* Main Map Viewport + Side Inspector */}
      <div className="grid gap-5 xl:grid-cols-4">
        <div className="glass-panel rounded-xl p-3 xl:col-span-3">
          {engine === 'threejs' ? (
            <CityScene3D
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              heightClass="h-[580px]"
              layers={{ ...DEFAULT_LAYERS, rain: rainEnabled }}
              cameraPreset={cameraPreset}
            />
          ) : engine === 'cesium3d' ? (
            <Cesium3DTilesView
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              rainEnabled={rainEnabled}
              cameraPreset={cameraPreset}
              heightClass="h-[580px]"
            />
          ) : (
            <GoogleMap3D
              zones={dynamicZones}
              selectedZoneCode={selectedZone?.zone_code || null}
              onSelectZone={(z) => setSelectedCode(z.zone_code)}
              rainfallMm={rainfallMm}
              rainEnabled={rainEnabled}
              showRiskPads={true}
              cameraPreset={cameraPreset}
              heightClass="h-[580px]"
            />
          )}

          {/* Telemetry strip under viewport */}
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-lg border border-slate-800/80 bg-[#0a0f19] px-3 py-2.5">
              <span className="text-[11px] text-slate-500">Est. Water Level</span>
              <p className="tabular-nums mt-0.5 font-mono text-sm font-semibold text-sky-300">
                {waterLevelM.toFixed(2)} m
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-[#0a0f19] px-3 py-2.5">
              <span className="text-[11px] text-slate-500">Flooded Corridors</span>
              <p
                className={`tabular-nums mt-0.5 font-mono text-sm font-semibold ${
                  floodedCount > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {floodedCount} / {roadStatuses.length}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-[#0a0f19] px-3 py-2.5">
              <span className="text-[11px] text-slate-500">Caution Roads</span>
              <p className="tabular-nums mt-0.5 font-mono text-sm font-semibold text-amber-300">
                {cautionCount}
              </p>
            </div>
            <div className="rounded-lg border border-slate-800/80 bg-[#0a0f19] px-3 py-2.5">
              <span className="text-[11px] text-slate-500">Storm Duration</span>
              <div className="mt-0.5 flex items-center gap-2">
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={0.5}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full"
                />
                <span className="tabular-nums font-mono text-xs text-slate-200">
                  {durationHours}h
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Side Sector Inspector */}
        <div className="space-y-4">
          <div className="glass-panel rounded-xl p-4">
            <h2 className="font-display text-sm font-semibold text-white">Sector Risk Index</h2>
            <div className="mt-3 space-y-1.5">
              {dynamicZones.map((z) => {
                const active = selectedZone?.zone_code === z.zone_code;
                return (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setSelectedCode(z.zone_code)}
                    className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-sky-500/45 bg-sky-500/10 text-white'
                        : 'border-slate-800/80 bg-[#0a0f19] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-medium">{z.zone_code}</span>
                    <RiskBadge category={z.risk_category} score={z.risk_score} />
                  </button>
                );
              })}
            </div>
          </div>

          {selectedZone && (
            <div className="glass-panel rounded-xl p-4">
              <p className="text-[10px] font-semibold uppercase tracking-widest text-sky-400">
                {selectedZone.zone_code}
              </p>
              <h3 className="font-display mt-0.5 text-base font-semibold text-white">
                {selectedZone.zone_name}
              </h3>
              <dl className="mt-3 space-y-2.5 border-t border-slate-800/80 pt-3 text-xs">
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400">
                    <MapPin className="h-3.5 w-3.5" /> Land Cover
                  </dt>
                  <dd className="capitalize text-slate-200">
                    {selectedZone.land_cover.replace('_', ' ')}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400">
                    <Compass className="h-3.5 w-3.5" /> Elevation / Slope
                  </dt>
                  <dd className="tabular-nums font-mono text-slate-200">
                    {selectedZone.elevation}m / {selectedZone.slope_deg}°
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400">
                    <Droplets className="h-3.5 w-3.5" /> Drainage Cap.
                  </dt>
                  <dd className="tabular-nums font-mono text-sky-300">
                    {selectedZone.drainage_capacity}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="flex items-center gap-1.5 text-slate-400">
                    <Route className="h-3.5 w-3.5" /> River Distance
                  </dt>
                  <dd className="tabular-nums font-mono text-slate-200">
                    {selectedZone.distance_to_water_m} m
                  </dd>
                </div>
              </dl>
            </div>
          )}

          <div className="glass-panel rounded-xl p-4">
            <h2 className="font-display text-sm font-semibold text-white">External Map Layers</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              <strong className="text-slate-200">3D Flood Terrain</strong> runs locally with zero API keys and shows real-time rising rainwater. Switch to <strong className="text-slate-200">Cesium 3D</strong> or <strong className="text-slate-200">Google Photorealistic 3D</strong> when a billed Map Tiles API key is active.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
