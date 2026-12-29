import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, CloudRain, Loader2, MapPin } from 'lucide-react';
import type { RiskCategory, Zone } from '../../types';
import type { CameraPresetKey } from '../../utils/cityModel';
import { RainCanvasOverlay } from './RainCanvasOverlay';

interface Cesium3DTilesViewProps {
  zones: Zone[];
  selectedZoneCode: string | null;
  onSelectZone?: (zone: Zone) => void;
  rainfallMm: number;
  rainEnabled?: boolean;
  cameraPreset?: CameraPresetKey | null;
  heightClass?: string;
}

const RISK_HEX: Record<RiskCategory, string> = {
  Critical: '#f43f5e',
  High: '#f97316',
  Moderate: '#eab308',
  Low: '#10b981',
};

interface CityTarget {
  id: 'sanfrancisco' | 'newyork' | 'tokyo' | 'chennai';
  label: string;
  lon: number;
  lat: number;
  height: number;
  headingDeg: number;
  pitchDeg: number;
}

const CITY_TARGETS: CityTarget[] = [
  { id: 'sanfrancisco', label: 'San Francisco', lon: -122.4194, lat: 37.7749, height: 680, headingDeg: 28, pitchDeg: -26 },
  { id: 'newyork', label: 'New York', lon: -74.006, lat: 40.7128, height: 760, headingDeg: 35, pitchDeg: -28 },
  { id: 'tokyo', label: 'Tokyo', lon: 139.7671, lat: 35.6812, height: 720, headingDeg: 18, pitchDeg: -26 },
  { id: 'chennai', label: 'Chennai', lon: 80.2707, lat: 13.0827, height: 950, headingDeg: 22, pitchDeg: -30 },
];

interface CesiumGlobal {
  Viewer: new (container: HTMLElement, options: Record<string, unknown>) => {
    scene: {
      globe: { show: boolean };
      primitives: { add: (p: unknown) => unknown };
      requestRender?: () => void;
    };
    camera: {
      flyTo: (opts: Record<string, unknown>) => void;
    };
    destroy: () => void;
    isDestroyed: () => boolean;
  };
  Cesium3DTileset: new (options: Record<string, unknown>) => {
    readyPromise?: Promise<unknown>;
  };
  Cartesian3: {
    fromDegrees: (lon: number, lat: number, height?: number) => unknown;
  };
  Math: {
    toRadians: (deg: number) => number;
  };
}

interface CesiumWindow extends Window {
  Cesium?: CesiumGlobal;
}

const CESIUM_JS_URL = 'https://ajax.googleapis.com/ajax/libs/cesiumjs/1.105/Build/Cesium/Cesium.js';
const CESIUM_CSS_URL = 'https://ajax.googleapis.com/ajax/libs/cesiumjs/1.105/Build/Cesium/Widgets/widgets.css';

let cesiumLoadPromise: Promise<void> | null = null;

function loadCesium(): Promise<void> {
  if (typeof window !== 'undefined' && (window as CesiumWindow).Cesium) {
    return Promise.resolve();
  }
  if (cesiumLoadPromise) return cesiumLoadPromise;

  cesiumLoadPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${CESIUM_CSS_URL}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = CESIUM_CSS_URL;
      document.head.appendChild(link);
    }

    const existing = document.querySelector(`script[src="${CESIUM_JS_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Failed to load CesiumJS script.')));
      return;
    }

    const script = document.createElement('script');
    script.src = CESIUM_JS_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      cesiumLoadPromise = null;
      reject(new Error('Could not reach CesiumJS CDN. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return cesiumLoadPromise;
}

function getWeatherLabel(rainfallMm: number): string {
  if (rainfallMm >= 150) return 'Extreme Storm';
  if (rainfallMm >= 100) return 'Heavy Monsoon';
  if (rainfallMm >= 45) return 'Moderate Rain';
  if (rainfallMm >= 10) return 'Light Drizzle';
  return 'Clear Sky';
}

export const Cesium3DTilesView: React.FC<Cesium3DTilesViewProps> = ({
  zones,
  selectedZoneCode,
  onSelectZone,
  rainfallMm,
  rainEnabled = true,
  cameraPreset = 'overview',
  heightClass = 'h-[540px]',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<InstanceType<CesiumGlobal['Viewer']> | null>(null);
  const [activeCity, setActiveCity] = useState<CityTarget>(CITY_TARGETS[0]);

  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [loading, setLoading] = useState(Boolean(apiKey));
  const [error, setError] = useState<string | null>(
    apiKey ? null : 'VITE_GOOGLE_MAPS_API_KEY is not set in frontend/.env.'
  );

  const flyToCity = (target: CityTarget, altitudeScale = 1) => {
    const Cesium = (window as CesiumWindow).Cesium;
    const viewer = viewerRef.current;
    if (!Cesium || !viewer || viewer.isDestroyed()) return;
    viewer.camera.flyTo({
      destination: Cesium.Cartesian3.fromDegrees(target.lon, target.lat, target.height * altitudeScale),
      orientation: {
        heading: Cesium.Math.toRadians(target.headingDeg),
        pitch: Cesium.Math.toRadians(target.pitchDeg),
        roll: 0,
      },
      duration: 1.6,
    });
  };

  useEffect(() => {
    if (!apiKey || !containerRef.current) return;
    let cancelled = false;

    loadCesium()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        const Cesium = (window as CesiumWindow).Cesium;
        if (!Cesium) {
          throw new Error('Cesium failed to initialize on window.');
        }

        const viewer = new Cesium.Viewer(containerRef.current, {
          imageryProvider: false,
          baseLayerPicker: false,
          geocoder: false,
          homeButton: false,
          sceneModePicker: false,
          navigationHelpButton: false,
          animation: false,
          timeline: false,
          fullscreenButton: true,
          requestRenderMode: false,
        });

        viewer.scene.globe.show = false;

        const tileset = new Cesium.Cesium3DTileset({
          url: `https://tile.googleapis.com/v1/3dtiles/root.json?key=${encodeURIComponent(apiKey)}`,
          showCreditsOnScreen: true,
        });

        viewer.scene.primitives.add(tileset);
        viewerRef.current = viewer;

        if (tileset.readyPromise) {
          tileset.readyPromise
            .then(() => {
              if (!cancelled) {
                flyToCity(CITY_TARGETS[0]);
                setLoading(false);
              }
            })
            .catch(() => {
              if (!cancelled) {
                setError(
                  'Google Photorealistic 3D Tiles could not load. Verify billing is active on your Google Cloud project, "Map Tiles API" is enabled, and HTTP referrers allow https://smartelam12-hub.github.io/* and http://localhost:5174/*. Switch to "3D Flood Terrain" for an instant local 3D rainwater view.'
                );
                setLoading(false);
              }
            });
        } else {
          flyToCity(CITY_TARGETS[0]);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to initialize CesiumJS.');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
      if (viewerRef.current && !viewerRef.current.isDestroyed()) {
        viewerRef.current.destroy();
        viewerRef.current = null;
      }
    };
  }, [apiKey]);

  // React to city switcher
  useEffect(() => {
    if (!loading && !error) {
      flyToCity(activeCity);
    }
  }, [activeCity]);

  // React to camera preset buttons
  useEffect(() => {
    if (loading || error || !cameraPreset) return;
    if (cameraPreset === 'topdown') {
      flyToCity({ ...activeCity, pitchDeg: -82 }, 1.65);
    } else if (cameraPreset === 'riverfront') {
      flyToCity({ ...activeCity, headingDeg: activeCity.headingDeg + 40, pitchDeg: -18 }, 0.68);
    } else if (cameraPreset === 'highlands') {
      flyToCity({ ...activeCity, headingDeg: activeCity.headingDeg + 145, pitchDeg: -22 }, 0.92);
    } else {
      flyToCity(activeCity, 1);
    }
  }, [cameraPreset]);

  return (
    <div className={`relative w-full overflow-hidden rounded-xl bg-[#050811] ${heightClass}`}>
      <div ref={containerRef} className="h-full w-full" />

      {/* Live rain & storm overlay over Google Photorealistic 3D Tiles */}
      {!error && !loading && (
        <RainCanvasOverlay rainfallMm={rainfallMm} enabled={rainEnabled} />
      )}

      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-slate-950/90 text-xs text-cyan-300">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Loading Google Photorealistic 3D Tiles (CesiumJS)...</span>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/95 p-6">
          <div className="max-w-md rounded-xl border border-amber-500/35 bg-amber-500/10 p-4 text-xs text-amber-100">
            <div className="mb-1.5 flex items-center gap-2 font-semibold text-amber-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Map Tiles API Notice
            </div>
            <p className="leading-relaxed text-amber-100/90">{error}</p>
          </div>
        </div>
      )}

      {/* City switcher (top-left) */}
      {!error && !loading && (
        <div className="absolute left-3 top-3 z-20 flex flex-wrap items-center gap-1 rounded-lg border border-slate-700/70 bg-slate-950/80 p-1 backdrop-blur">
          <span className="flex items-center gap-1 px-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
            <MapPin className="h-3 w-3 text-cyan-400" />
          </span>
          {CITY_TARGETS.map((city) => (
            <button
              key={city.id}
              type="button"
              onClick={() => setActiveCity(city)}
              className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition ${
                activeCity.id === city.id
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                  : 'text-slate-400 hover:text-white border border-transparent'
              }`}
            >
              {city.label}
            </button>
          ))}
        </div>
      )}

      {/* Weather HUD badge (top-right) */}
      {!error && !loading && (
        <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-2 rounded-lg border border-cyan-500/35 bg-slate-950/80 px-3 py-1.5 font-mono text-[11px] text-cyan-200 backdrop-blur">
          <CloudRain className="h-3.5 w-3.5 text-cyan-400" />
          <span>{getWeatherLabel(rainfallMm)}</span>
          <span className="text-slate-500">|</span>
          <span>{rainfallMm} mm</span>
        </div>
      )}

      {/* Zone risk pills (bottom-left) */}
      {!error && !loading && (
        <div className="absolute bottom-8 left-3 z-20 flex flex-wrap gap-1.5">
          {zones.map((z) => {
            const active = z.zone_code === selectedZoneCode;
            return (
              <button
                key={z.id}
                type="button"
                onClick={() => onSelectZone && onSelectZone(z)}
                className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold backdrop-blur transition ${
                  active
                    ? 'border-cyan-300 bg-cyan-500/30 text-white'
                    : 'border-slate-700/80 bg-slate-950/80 text-slate-200 hover:border-cyan-400/60'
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
