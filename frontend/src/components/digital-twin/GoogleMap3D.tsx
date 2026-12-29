import React, { useEffect, useRef, useState } from 'react';
import { CloudRain, Loader2 } from 'lucide-react';
import type { RiskCategory, Zone } from '../../types';
import type { CameraPresetKey } from '../../utils/cityModel';
import { RainCanvasOverlay } from './RainCanvasOverlay';
import { SATELLITE_CITIES, SatelliteMapFallback } from './SatelliteMapFallback';

interface GoogleMap3DProps {
  zones: Zone[];
  selectedZoneCode: string | null;
  onSelectZone?: (zone: Zone) => void;
  rainfallMm: number;
  rainEnabled?: boolean;
  showRiskPads?: boolean;
  cameraPreset?: CameraPresetKey | null;
  heightClass?: string;
}

const RISK_HEX: Record<RiskCategory, string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Moderate: '#eab308',
  Low: '#10b981',
};

const ZONE_BOUNDS: Record<string, Array<{ lat: number; lng: number; altitude: number }>> = {
  'ZONE-A': [
    { lat: 13.066, lng: 80.242, altitude: 2 },
    { lat: 13.066, lng: 80.264, altitude: 2 },
    { lat: 13.081, lng: 80.264, altitude: 2 },
    { lat: 13.081, lng: 80.242, altitude: 2 },
  ],
  'ZONE-B': [
    { lat: 13.066, lng: 80.265, altitude: 2 },
    { lat: 13.066, lng: 80.287, altitude: 2 },
    { lat: 13.081, lng: 80.287, altitude: 2 },
    { lat: 13.081, lng: 80.265, altitude: 2 },
  ],
  'ZONE-C': [
    { lat: 13.074, lng: 80.288, altitude: 2 },
    { lat: 13.074, lng: 80.308, altitude: 2 },
    { lat: 13.095, lng: 80.308, altitude: 2 },
    { lat: 13.095, lng: 80.288, altitude: 2 },
  ],
  'ZONE-D': [
    { lat: 13.083, lng: 80.265, altitude: 2 },
    { lat: 13.083, lng: 80.287, altitude: 2 },
    { lat: 13.098, lng: 80.287, altitude: 2 },
    { lat: 13.098, lng: 80.265, altitude: 2 },
  ],
  'ZONE-E': [
    { lat: 13.083, lng: 80.242, altitude: 2 },
    { lat: 13.083, lng: 80.264, altitude: 2 },
    { lat: 13.1, lng: 80.264, altitude: 2 },
    { lat: 13.1, lng: 80.242, altitude: 2 },
  ],
};

const CAMERA_3D_PRESETS: Record<
  CameraPresetKey,
  { center: { lat: number; lng: number; altitude: number }; tilt: number; range: number; heading: number }
> = {
  overview: { center: { lat: 13.0827, lng: 80.2707, altitude: 40 }, tilt: 67.5, range: 2600, heading: 22 },
  riverfront: { center: { lat: 13.073, lng: 80.256, altitude: 25 }, tilt: 70, range: 1350, heading: 48 },
  topdown: { center: { lat: 13.0827, lng: 80.2707, altitude: 120 }, tilt: 12, range: 4800, heading: 0 },
  highlands: { center: { lat: 13.091, lng: 80.253, altitude: 45 }, tilt: 66, range: 1650, heading: 145 },
};

interface Map3DEl extends HTMLElement {
  flyCameraTo?: (opts: { endCamera: Record<string, unknown>; durationMillis?: number }) => void;
  append: (...nodes: Node[]) => void;
}

interface GMaps3DLib {
  Map3DElement?: new (opts: Record<string, unknown>) => Map3DEl;
  MapMode?: { SATELLITE?: unknown; HYBRID?: unknown };
  Polygon3DElement?: new (opts: Record<string, unknown>) => HTMLElement & {
    outerCoordinates?: Array<{ lat: number; lng: number; altitude: number }>;
  };
  AltitudeMode?: { CLAMP_TO_GROUND?: string; RELATIVE_TO_GROUND?: string };
}

interface GMapsWindow extends Window {
  google?: {
    maps: {
      importLibrary?: (lib: string) => Promise<GMaps3DLib>;
    };
  };
  gm_authFailure?: () => void;
}

let scriptPromise: Promise<void> | null = null;

function loadGoogleMapsBeta(apiKey: string): Promise<void> {
  if (typeof window !== 'undefined' && (window as GMapsWindow).google?.maps?.importLibrary) {
    return Promise.resolve();
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-google-maps-3d="realitytwin"]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Maps 3D script')));
      return;
    }
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=beta&loading=async&libraries=maps3d`;
    script.async = true;
    script.defer = true;
    script.setAttribute('data-google-maps-3d', 'realitytwin');
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error('Could not reach Google Maps 3D API.'));
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

function getWeatherLabel(rainfallMm: number): string {
  if (rainfallMm >= 150) return 'Extreme Storm';
  if (rainfallMm >= 100) return 'Heavy Monsoon';
  if (rainfallMm >= 45) return 'Moderate Rain';
  if (rainfallMm >= 10) return 'Light Drizzle';
  return 'Clear Sky';
}

export const GoogleMap3D: React.FC<GoogleMap3DProps> = ({
  zones,
  selectedZoneCode,
  onSelectZone,
  rainfallMm,
  rainEnabled = true,
  showRiskPads = true,
  cameraPreset = 'overview',
  heightClass = 'h-[540px]',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const map3DRef = useRef<Map3DEl | null>(null);
  const libRef = useRef<GMaps3DLib | null>(null);
  const overlaysRef = useRef<HTMLElement[]>([]);
  const [fallbackCity, setFallbackCity] = useState(SATELLITE_CITIES[0]);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [loading, setLoading] = useState(Boolean(apiKey));
  const [fallbackReason, setFallbackReason] = useState<string | null>(
    apiKey ? null : 'Google Maps API key not set — showing free 3D Satellite imagery.'
  );

  useEffect(() => {
    if (!apiKey || !hostRef.current) return;
    let cancelled = false;
    const win = window as GMapsWindow;

    win.gm_authFailure = () => {
      if (!cancelled) {
        setFallbackReason('Google Maps authentication failed — showing free 3D Satellite imagery.');
        setLoading(false);
      }
    };

    loadGoogleMapsBeta(apiKey)
      .then(async () => {
        if (cancelled || !hostRef.current) return;
        const importLib = win.google?.maps?.importLibrary;
        if (!importLib) {
          throw new Error('Google Maps importLibrary unavailable');
        }
        const maps3d = await importLib('maps3d');
        if (cancelled || !hostRef.current) return;
        if (!maps3d || typeof maps3d.Map3DElement !== 'function') {
          throw new Error('Google Maps3DElement is unavailable for this key or browser.');
        }

        libRef.current = maps3d;
        hostRef.current.innerHTML = '';

        const initial = CAMERA_3D_PRESETS.overview;
        const mapOptions: Record<string, unknown> = {
          center: initial.center,
          tilt: initial.tilt,
          range: initial.range,
          heading: initial.heading,
        };
        if (maps3d.MapMode?.SATELLITE) {
          mapOptions.mode = maps3d.MapMode.SATELLITE;
        }

        const map3D = new maps3d.Map3DElement(mapOptions);
        map3D.style.display = 'block';
        map3D.style.width = '100%';
        map3D.style.height = '100%';

        hostRef.current.appendChild(map3D);
        map3DRef.current = map3D;
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setFallbackReason(
            err instanceof Error
              ? `${err.message} — showing free 3D Satellite imagery.`
              : 'Showing free 3D Satellite imagery.'
          );
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [apiKey]);

  // Smooth fly-to when cameraPreset changes
  useEffect(() => {
    if (!cameraPreset || !map3DRef.current?.flyCameraTo || fallbackReason) return;
    try {
      const preset = CAMERA_3D_PRESETS[cameraPreset];
      map3DRef.current.flyCameraTo({
        endCamera: preset,
        durationMillis: 1400,
      });
    } catch {
      // Ignore camera transition errors gracefully
    }
  }, [cameraPreset, fallbackReason]);

  // Update 3D ground-clamped flood risk polygons
  useEffect(() => {
    const map3D = map3DRef.current;
    const lib = libRef.current;
    if (!map3D || !lib?.Polygon3DElement || fallbackReason) return;

    try {
      overlaysRef.current.forEach((el) => el.remove());
      overlaysRef.current = [];

      if (!showRiskPads) return;

      zones.forEach((zone) => {
        const coords = ZONE_BOUNDS[zone.zone_code];
        if (!coords) return;
        const isSelected = zone.zone_code === selectedZoneCode;
        const color = RISK_HEX[zone.risk_category];

        const poly = new lib.Polygon3DElement!({
          altitudeMode: lib.AltitudeMode?.CLAMP_TO_GROUND || 'CLAMP_TO_GROUND',
          fillColor: `${color}${isSelected ? '66' : '3D'}`,
          strokeColor: isSelected ? '#38bdf8' : color,
          strokeWidth: isSelected ? 6 : 3,
          drawsOccludedSegments: false,
        });
        poly.outerCoordinates = coords;
        map3D.append(poly);
        overlaysRef.current.push(poly);
      });
    } catch {
      // Ignore polygon overlay errors
    }
  }, [zones, selectedZoneCode, showRiskPads, loading, fallbackReason]);

  // Seamless photorealistic 3D satellite fallback when Google 3D API fails
  if (fallbackReason) {
    return (
      <SatelliteMapFallback
        zones={zones}
        selectedZoneCode={selectedZoneCode}
        onSelectZone={onSelectZone}
        rainfallMm={rainfallMm}
        rainEnabled={rainEnabled}
        showRiskPads={showRiskPads}
        cameraPreset={cameraPreset}
        heightClass={heightClass}
        activeCity={fallbackCity}
        onCityChange={setFallbackCity}
        notice={fallbackReason}
      />
    );
  }

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-[#050811] ${heightClass}`}>
      <div ref={hostRef} className="h-full w-full" />

      {!loading && <RainCanvasOverlay rainfallMm={rainfallMm} enabled={rainEnabled} />}

      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-xs text-sky-300">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading Google Photorealistic 3D Map...</span>
        </div>
      )}

      {!loading && (
        <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-sky-500/35 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px] text-sky-200 backdrop-blur">
          <CloudRain className="h-3.5 w-3.5 text-sky-400" />
          <span>{getWeatherLabel(rainfallMm)}</span>
          <span className="text-slate-600">|</span>
          <span>{rainfallMm} mm</span>
        </div>
      )}

      {!loading && (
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
      )}
    </div>
  );
};
