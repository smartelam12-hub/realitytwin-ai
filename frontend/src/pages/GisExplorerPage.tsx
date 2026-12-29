import React, { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  MapPin,
  Upload,
} from 'lucide-react';
import type { Zone } from '../types';
import { RiskBadge } from '../components/dashboard/RiskBadge';

interface UploadSummary {
  ok: boolean;
  filename: string;
  rows_received: number;
  rows_valid: number;
  rows_rejected: number;
  errors: string[];
  saved_to_supabase: boolean;
  sample_rows: Array<{
    zone_code: string;
    rainfall_mm: number;
    duration_hours: number;
    water_level_m: number | null;
    humidity_pct: number | null;
  }>;
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const SAMPLE_CSV = `zone_code,rainfall_mm,duration_hours,water_level_m,humidity_pct,temperature_c
ZONE-A,128.4,3.0,2.62,93,26.1
ZONE-B,101.2,3.0,1.94,90,26.5
ZONE-C,76.8,2.5,1.18,85,27.0
ZONE-D,59.0,2.0,0.82,81,27.4
ZONE-E,41.5,2.0,0.44,77,26.8
`;

function buildFallbackGeoJson(zones: Zone[]) {
  const boxes: Record<string, [number, number, number, number]> = {
    'ZONE-A': [80.242, 13.066, 80.264, 13.081],
    'ZONE-B': [80.265, 13.066, 80.287, 13.081],
    'ZONE-C': [80.288, 13.074, 80.308, 13.095],
    'ZONE-D': [80.265, 13.083, 80.287, 13.098],
    'ZONE-E': [80.242, 13.083, 80.264, 13.1],
  };
  return {
    center: [80.2707, 13.0827] as [number, number],
    layers: {
      zones: {
        type: 'FeatureCollection' as const,
        features: zones.map((z) => {
          const [minLng, minLat, maxLng, maxLat] = boxes[z.zone_code] || [80.26, 13.07, 80.28, 13.09];
          return {
            type: 'Feature' as const,
            properties: {
              zone_code: z.zone_code,
              zone_name: z.zone_name,
              elevation_m: z.elevation,
              slope_deg: z.slope_deg,
              drainage_capacity: z.drainage_capacity,
              risk_score: z.risk_score,
              risk_category: z.risk_category,
            },
            geometry: {
              type: 'Polygon' as const,
              coordinates: [[[minLng, minLat], [maxLng, minLat], [maxLng, maxLat], [minLng, maxLat], [minLng, minLat]]],
            },
          };
        }),
      },
      roads: {
        type: 'FeatureCollection' as const,
        features: [
          { type: 'Feature' as const, properties: { name: 'Riverfront Express Rd', status: 'Flooded' }, geometry: { type: 'LineString' as const, coordinates: [[80.242, 13.067], [80.286, 13.067]] } },
          { type: 'Feature' as const, properties: { name: 'South Basin Underpass', status: 'Caution' }, geometry: { type: 'LineString' as const, coordinates: [[80.264, 13.073], [80.288, 13.073]] } },
          { type: 'Feature' as const, properties: { name: 'Central Spine Avenue', status: 'Open' }, geometry: { type: 'LineString' as const, coordinates: [[80.287, 13.066], [80.287, 13.099]] } },
          { type: 'Feature' as const, properties: { name: 'Highland Ridge Bypass', status: 'Open' }, geometry: { type: 'LineString' as const, coordinates: [[80.242, 13.098], [80.288, 13.098]] } },
        ],
      },
      drainage: {
        type: 'FeatureCollection' as const,
        features: [
          { type: 'Feature' as const, properties: { name: 'West Stormwater Trunk' }, geometry: { type: 'LineString' as const, coordinates: [[80.252, 13.092], [80.253, 13.078], [80.252, 13.063]] } },
          { type: 'Feature' as const, properties: { name: 'Central Basin Conduit' }, geometry: { type: 'LineString' as const, coordinates: [[80.276, 13.091], [80.275, 13.077], [80.276, 13.063]] } },
          { type: 'Feature' as const, properties: { name: 'East Park Outfall' }, geometry: { type: 'LineString' as const, coordinates: [[80.298, 13.088], [80.295, 13.072], [80.289, 13.063]] } },
        ],
      },
      water_body: {
        type: 'FeatureCollection' as const,
        features: [
          {
            type: 'Feature' as const,
            properties: { name: 'Demo River Channel' },
            geometry: {
              type: 'Polygon' as const,
              coordinates: [[[80.238, 13.059], [80.312, 13.059], [80.312, 13.0655], [80.238, 13.0655], [80.238, 13.059]]],
            },
          },
        ],
      },
    },
  };
}

export const GisExplorerPage: React.FC<{ zones: Zone[] }> = ({ zones }) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [selectedZone, setSelectedZone] = useState<Zone | null>(zones[0] || null);
  const [visible, setVisible] = useState({
    zones: true,
    roads: true,
    drainage: true,
    water_body: true,
  });
  const [uploadSummary, setUploadSummary] = useState<UploadSummary | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new maplibregl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          cartoDark: {
            type: 'raster',
            tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors © CARTO',
          },
        },
        layers: [{ id: 'carto-dark', type: 'raster', source: 'cartoDark' }],
      },
      center: [80.2707, 13.081],
      zoom: 12.6,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right');
    mapRef.current = map;

    map.on('load', async () => {
      let geoData = buildFallbackGeoJson(zones);
      try {
        const res = await fetch(`${API_BASE}/api/gis/layers`);
        if (res.ok) {
          const apiData = await res.json();
          if (apiData?.layers) geoData = apiData;
        }
      } catch {
        // Fallback silently to local GeoJSON
      }

      map.addSource('water_body', { type: 'geojson', data: geoData.layers.water_body as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'water_body-fill',
        type: 'fill',
        source: 'water_body',
        paint: { 'fill-color': '#0284c7', 'fill-opacity': 0.55 },
      });

      map.addSource('zones', { type: 'geojson', data: geoData.layers.zones as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'zones-fill',
        type: 'fill',
        source: 'zones',
        paint: {
          'fill-color': [
            'match',
            ['get', 'risk_category'],
            'Critical', '#f43f5e',
            'High', '#f97316',
            'Moderate', '#eab308',
            '#10b981',
          ],
          'fill-opacity': 0.32,
        },
      });
      map.addLayer({
        id: 'zones-outline',
        type: 'line',
        source: 'zones',
        paint: { 'line-color': '#67e8f9', 'line-width': 1.5, 'line-opacity': 0.7 },
      });

      map.addSource('roads', { type: 'geojson', data: geoData.layers.roads as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'roads-line',
        type: 'line',
        source: 'roads',
        paint: {
          'line-color': [
            'match',
            ['get', 'status'],
            'Flooded', '#f43f5e',
            'Caution', '#f59e0b',
            '#94a3b8',
          ],
          'line-width': 3.5,
        },
      });

      map.addSource('drainage', { type: 'geojson', data: geoData.layers.drainage as GeoJSON.FeatureCollection });
      map.addLayer({
        id: 'drainage-line',
        type: 'line',
        source: 'drainage',
        paint: { 'line-color': '#22d3ee', 'line-width': 2.5, 'line-dasharray': [2, 2] },
      });

      map.on('click', 'zones-fill', (e) => {
        const props = e.features?.[0]?.properties;
        if (!props?.zone_code) return;
        const found = zones.find((z) => z.zone_code === props.zone_code);
        if (found) setSelectedZone(found);
      });

      map.on('mouseenter', 'zones-fill', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'zones-fill', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [zones]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const setVis = (ids: string[], show: boolean) => {
      ids.forEach((id) => {
        if (map.getLayer(id)) {
          map.setLayoutProperty(id, 'visibility', show ? 'visible' : 'none');
        }
      });
    };
    setVis(['zones-fill', 'zones-outline'], visible.zones);
    setVis(['roads-line'], visible.roads);
    setVis(['drainage-line'], visible.drainage);
    setVis(['water_body-fill'], visible.water_body);
  }, [visible]);

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'realitytwin_sample_environmental.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch(`${API_BASE}/api/data/upload`, {
        method: 'POST',
        body: formData,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
        throw new Error(err.detail || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as UploadSummary;
      setUploadSummary(data);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload CSV');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <span className="inline-block rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 text-[11px] font-medium text-cyan-300">
            Phase 3 — Geospatial &amp; Environmental Intelligence
          </span>
          <h1 className="font-display mt-1.5 text-2xl font-bold text-white">GIS Explorer &amp; Data Upload</h1>
          <p className="mt-1 text-sm text-slate-400">
            Interactive MapLibre GL JS spatial layers over MetroTwin Demo City + validated CSV environmental ingestion.
          </p>
        </div>

        <div className="glass-panel flex flex-wrap items-center gap-1.5 rounded-xl p-2">
          <span className="flex items-center gap-1 px-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
            <Layers className="h-3.5 w-3.5 text-cyan-400" /> Layers
          </span>
          {(
            [
              ['zones', 'Zones'],
              ['roads', 'Roads'],
              ['drainage', 'Drainage'],
              ['water_body', 'River'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setVisible((prev) => ({ ...prev, [key]: !prev[key] }))}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                visible[key]
                  ? 'border-cyan-500/45 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-950/60 text-slate-500'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Map + Zone Inspector */}
      <div className="grid gap-5 xl:grid-cols-4">
        <div className="glass-panel rounded-xl p-3 xl:col-span-3">
          <div ref={mapContainerRef} className="h-[440px] w-full overflow-hidden rounded-lg bg-[#050811]" />
          <div className="mt-3 flex flex-wrap items-center gap-4 px-1 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-rose-500/80" />Critical / Flooded</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-orange-500/80" />High Risk</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-amber-400/80" />Moderate / Caution</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded bg-emerald-500/80" />Low Risk</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-1 w-4 bg-cyan-400" />Stormwater Drainage</span>
          </div>
        </div>

        <div className="glass-panel space-y-4 rounded-xl p-4">
          <h2 className="font-display flex items-center gap-1.5 text-sm font-semibold text-white">
            <MapPin className="h-4 w-4 text-cyan-400" /> Spatial Feature Inspector
          </h2>
          {selectedZone ? (
            <div className="space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-cyan-400">{selectedZone.zone_code}</p>
                  <p className="font-display text-base font-semibold text-white">{selectedZone.zone_name}</p>
                </div>
                <RiskBadge category={selectedZone.risk_category} score={selectedZone.risk_score} />
              </div>
              <dl className="space-y-2 border-t border-slate-800/80 pt-3">
                <div className="flex justify-between"><dt className="text-slate-400">Elevation</dt><dd className="font-mono text-slate-200">{selectedZone.elevation} m</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Slope</dt><dd className="font-mono text-slate-200">{selectedZone.slope_deg}°</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Drainage Cap.</dt><dd className="font-mono text-cyan-300">{selectedZone.drainage_capacity}%</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Land Cover</dt><dd className="capitalize text-slate-200">{selectedZone.land_cover.replace('_', ' ')}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-400">Water Distance</dt><dd className="font-mono text-slate-200">{selectedZone.distance_to_water_m} m</dd></div>
              </dl>
              <p className="text-[11px] text-slate-500">Click any polygon on the map to inspect its spatial attributes.</p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Environmental CSV Upload & Validation */}
      <div className="glass-panel rounded-xl p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-semibold text-white">
              <FileSpreadsheet className="h-5 w-5 text-cyan-400" />
              Environmental CSV Upload &amp; Validation
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Required columns: <code className="font-mono text-cyan-300">zone_code, rainfall_mm, duration_hours</code> · Optional: <code className="font-mono text-slate-300">water_level_m, humidity_pct, temperature_c</code>
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-cyan-500/40"
            >
              <Download className="h-3.5 w-3.5" />
              Sample CSV
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-cyan-500 px-3.5 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400">
              <Upload className="h-3.5 w-3.5" />
              {uploading ? 'Validating...' : 'Upload CSV'}
              <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} disabled={uploading} />
            </label>
          </div>
        </div>

        {uploadError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{uploadError}</span>
          </div>
        )}

        {uploadSummary && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {uploadSummary.rows_valid} valid / {uploadSummary.rows_received} rows
              </span>
              {uploadSummary.rows_rejected > 0 && (
                <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-amber-300">
                  {uploadSummary.rows_rejected} rejected
                </span>
              )}
              <span className="rounded-full border border-slate-700 bg-slate-900 px-3 py-1 text-slate-300">
                {uploadSummary.saved_to_supabase ? 'Saved to Supabase' : 'Validated in API memory'}
              </span>
            </div>

            {uploadSummary.errors.length > 0 && (
              <ul className="space-y-1 rounded-lg border border-amber-500/25 bg-amber-500/5 p-3 text-xs text-amber-200">
                {uploadSummary.errors.map((err, i) => (
                  <li key={i}>• {err}</li>
                ))}
              </ul>
            )}

            {uploadSummary.sample_rows.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 uppercase tracking-wider text-slate-400">
                      <th className="pb-2 pr-4">Zone</th>
                      <th className="pb-2 pr-4">Rainfall (mm)</th>
                      <th className="pb-2 pr-4">Duration (hr)</th>
                      <th className="pb-2 pr-4">Water Level (m)</th>
                      <th className="pb-2">Humidity (%)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {uploadSummary.sample_rows.map((r, i) => (
                      <tr key={i}>
                        <td className="py-2 pr-4 font-mono text-cyan-300">{r.zone_code}</td>
                        <td className="py-2 pr-4 font-mono text-slate-200">{r.rainfall_mm}</td>
                        <td className="py-2 pr-4 font-mono text-slate-200">{r.duration_hours}</td>
                        <td className="py-2 pr-4 font-mono text-slate-200">{r.water_level_m ?? '—'}</td>
                        <td className="py-2 font-mono text-slate-200">{r.humidity_pct ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
