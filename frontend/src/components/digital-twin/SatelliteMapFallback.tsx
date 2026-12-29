import React, { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { CloudRain, Info, MapPin } from 'lucide-react';
import type { RiskCategory, Zone } from '../../types';
import type { CameraPresetKey } from '../../utils/cityModel';
import { RainCanvasOverlay } from './RainCanvasOverlay';

export interface CityViewTarget {
  id: string;
  label: string;
  lon: number;
  lat: number;
  zoom: number;
  bearing: number;
  pitch: number;
}

export const SATELLITE_CITIES: CityViewTarget[] = [
  { id: 'chennai', label: 'Chennai', lon: 80.2707, lat: 13.0827, zoom: 13.2, bearing: 22, pitch: 58 },
  { id: 'sanfrancisco', label: 'San Francisco', lon: -122.4194, lat: 37.7749, zoom: 13.8, bearing: 28, pitch: 60 },
  { id: 'newyork', label: 'New York', lon: -74.006, lat: 40.7128, zoom: 13.4, bearing: 35, pitch: 60 },
  { id: 'tokyo', label: 'Tokyo', lon: 139.7671, lat: 35.6812, zoom: 13.6, bearing: 18, pitch: 58 },
];

const RISK_HEX: Record<RiskCategory, string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Moderate: '#eab308',
  Low: '#10b981',
};

const ZONE_POLYGONS: Record<string, [number, number][]> = {
  'ZONE-A': [
    [80.242, 13.066],
    [80.264, 13.066],
    [80.264, 13.081],
    [80.242, 13.081],
    [80.242, 13.066],
  ],
  'ZONE-B': [
    [80.265, 13.066],
    [80.287, 13.066],
    [80.287, 13.081],
    [80.265, 13.081],
    [80.265, 13.066],
  ],
  'ZONE-C': [
    [80.288, 13.074],
    [80.308, 13.074],
    [80.308, 13.095],
    [80.288, 13.095],
    [80.288, 13.074],
  ],
  'ZONE-D': [
    [80.265, 13.083],
    [80.287, 13.083],
    [80.287, 13.098],
    [80.265, 13.098],
    [80.265, 13.083],
  ],
  'ZONE-E': [
    [80.242, 13.083],
    [80.264, 13.083],
    [80.264, 13.1],
    [80.242, 13.1],
    [80.242, 13.083],
  ],
};

function getWeatherLabel(rainfallMm: number): string {
  if (rainfallMm >= 150) return 'Extreme Storm';
  if (rainfallMm >= 100) return 'Heavy Monsoon';
  if (rainfallMm >= 45) return 'Moderate Rain';
  if (rainfallMm >= 10) return 'Light Drizzle';
  return 'Clear Sky';
}

interface SatelliteMapFallbackProps {
  zones: Zone[];
  selectedZoneCode: string | null;
  onSelectZone?: (zone: Zone) => void;
  rainfallMm: number;
  rainEnabled?: boolean;
  showRiskPads?: boolean;
  cameraPreset?: CameraPresetKey | null;
  heightClass?: string;
  activeCity?: CityViewTarget;
  onCityChange?: (city: CityViewTarget) => void;
  notice?: string | null;
}

export const SatelliteMapFallback: React.FC<SatelliteMapFallbackProps> = ({
  zones,
  selectedZoneCode,
  onSelectZone,
  rainfallMm,
  rainEnabled = true,
  showRiskPads = true,
  cameraPreset = 'overview',
  heightClass = 'h-[540px]',
  activeCity = SATELLITE_CITIES[0],
  onCityChange,
  notice,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const buildGeoJson = (list: Zone[], selected: string | null) => ({
    type: 'FeatureCollection' as const,
    features: list
      .filter((z) => ZONE_POLYGONS[z.zone_code])
      .map((z) => ({
        type: 'Feature' as const,
        properties: {
          zone_code: z.zone_code,
          zone_name: z.zone_name,
          risk_category: z.risk_category,
          risk_score: z.risk_score,
          is_selected: z.zone_code === selected ? 1 : 0,
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [ZONE_POLYGONS[z.zone_code]],
        },
      })),
  });

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        sources: {
          esriSatellite: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
            attribution: 'Tiles © Esri — Maxar, Earthstar Geographics',
          },
          esriLabels: {
            type: 'raster',
            tiles: [
              'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
            ],
            tileSize: 256,
          },
        },
        layers: [
          {
            id: 'satellite-base',
            type: 'raster',
            source: 'esriSatellite',
            paint: { 'raster-contrast': 0.08, 'raster-brightness-max': 0.92 },
          },
          {
            id: 'satellite-labels',
            type: 'raster',
            source: 'esriLabels',
            paint: { 'raster-opacity': 0.85 },
          },
        ],
      },
      center: [activeCity.lon, activeCity.lat],
      zoom: activeCity.zoom,
      pitch: activeCity.pitch,
      bearing: activeCity.bearing,
      maxPitch: 75,
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
    mapRef.current = map;

    map.on('load', () => {
      map.addSource('flood-zones', {
        type: 'geojson',
        data: buildGeoJson(zones, selectedZoneCode),
      });

      map.addLayer({
        id: 'flood-zones-fill',
        type: 'fill',
        source: 'flood-zones',
        layout: { visibility: showRiskPads ? 'visible' : 'none' },
        paint: {
          'fill-color': [
            'match',
            ['get', 'risk_category'],
            'Critical', '#f43f5e',
            'High', '#f97316',
            'Moderate', '#eab308',
            '#10b981',
          ],
          'fill-opacity': ['case', ['==', ['get', 'is_selected'], 1], 0.42, 0.22],
        },
      });

      map.addLayer({
        id: 'flood-zones-line',
        type: 'line',
        source: 'flood-zones',
        layout: { visibility: showRiskPads ? 'visible' : 'none' },
        paint: {
          'line-color': [
            'case',
            ['==', ['get', 'is_selected'], 1],
            '#38bdf8',
            [
              'match',
              ['get', 'risk_category'],
              'Critical', '#fb7185',
              'High', '#fb923c',
              'Moderate', '#facc15',
              '#34d399',
            ],
          ],
          'line-width': ['case', ['==', ['get', 'is_selected'], 1], 3, 1.5],
        },
      });

      map.on('click', 'flood-zones-fill', (e) => {
        const code = e.features?.[0]?.properties?.zone_code;
        if (!code || !onSelectZone) return;
        const found = zones.find((z) => z.zone_code === code);
        if (found) onSelectZone(found);
      });

      map.on('mouseenter', 'flood-zones-fill', () => {
        map.getCanvas().style.cursor = 'pointer';
      });
      map.on('mouseleave', 'flood-zones-fill', () => {
        map.getCanvas().style.cursor = '';
      });
    });

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update GeoJSON data and visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;
    const src = map.getSource('flood-zones') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData(buildGeoJson(zones, selectedZoneCode));
    const vis = showRiskPads ? 'visible' : 'none';
    if (map.getLayer('flood-zones-fill')) map.setLayoutProperty('flood-zones-fill', 'visibility', vis);
    if (map.getLayer('flood-zones-line')) map.setLayoutProperty('flood-zones-line', 'visibility', vis);
  }, [zones, selectedZoneCode, showRiskPads]);

  // Smooth city switch
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo({
      center: [activeCity.lon, activeCity.lat],
      zoom: activeCity.zoom,
      pitch: activeCity.pitch,
      bearing: activeCity.bearing,
      duration: 1400,
    });
  }, [activeCity]);

  // Camera presets
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !cameraPreset) return;
    if (cameraPreset === 'topdown') {
      map.flyTo({ center: [activeCity.lon, activeCity.lat], zoom: activeCity.zoom - 0.5, pitch: 0, bearing: 0, duration: 1100 });
    } else if (cameraPreset === 'riverfront') {
      map.flyTo({ center: [activeCity.lon - 0.008, activeCity.lat - 0.009], zoom: activeCity.zoom + 0.8, pitch: 66, bearing: 44, duration: 1100 });
    } else if (cameraPreset === 'highlands') {
      map.flyTo({ center: [activeCity.lon - 0.012, activeCity.lat + 0.008], zoom: activeCity.zoom + 0.4, pitch: 62, bearing: 140, duration: 1100 });
    } else {
      map.flyTo({ center: [activeCity.lon, activeCity.lat], zoom: activeCity.zoom, pitch: activeCity.pitch, bearing: activeCity.bearing, duration: 1100 });
    }
  }, [cameraPreset]);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-[#050811] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Live rainfall + rising floating rainwater overlay */}
      <RainCanvasOverlay rainfallMm={rainfallMm} enabled={rainEnabled} showWaterSheet={true} />

      {/* City switcher (top-left) */}
      <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/80 p-1 backdrop-blur">
        <span className="flex items-center px-1.5 text-sky-400">
          <MapPin className="h-3.5 w-3.5" />
        </span>
        {SATELLITE_CITIES.map((city) => (
          <button
            key={city.id}
            type="button"
            onClick={() => onCityChange && onCityChange(city)}
            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
              activeCity.id === city.id
                ? 'border border-sky-400/50 bg-sky-500/25 text-sky-100'
                : 'border border-transparent text-slate-300 hover:text-white'
            }`}
          >
            {city.label}
          </button>
        ))}
      </div>

      {/* Weather HUD badge (top-right) */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-sky-500/35 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px] text-sky-200 backdrop-blur">
        <CloudRain className="h-3.5 w-3.5 text-sky-400" />
        <span>{getWeatherLabel(rainfallMm)}</span>
        <span className="text-slate-600">|</span>
        <span>{rainfallMm} mm</span>
      </div>

      {/* Subtle status pill when operating in satellite fallback mode */}
      {notice && (
        <div
          title={notice}
          className="absolute left-3 top-12 z-20 flex max-w-xs items-center gap-1.5 rounded-md border border-slate-700/70 bg-slate-950/80 px-2.5 py-1 text-[10px] text-slate-300 backdrop-blur"
        >
          <Info className="h-3 w-3 shrink-0 text-sky-400" />
          <span className="truncate">3D Satellite Mode (Esri Imagery)</span>
        </div>
      )}

      {/* Clickable zone quick-select pills (bottom-left) */}
      <div className="absolute bottom-3 left-3 z-20 flex flex-wrap gap-1.5">
        {zones.map((z) => {
          const active = z.zone_code === selectedZoneCode;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => onSelectZone && onSelectZone(z)}
              className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold backdrop-blur transition ${
                active
                  ? 'border-sky-300 bg-sky-500/30 text-white'
                  : 'border-slate-700/80 bg-slate-950/80 text-slate-200 hover:border-sky-400/60'
              }`}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: RISK_HEX[z.risk_category] }}
              />
              {z.zone_code}
              <span className="font-mono opacity-80">{z.risk_score.toFixed(0)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
