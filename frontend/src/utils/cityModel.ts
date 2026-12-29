import type { RiskCategory, Zone } from '../types';
import { classifyRisk } from '../services/api';

export interface LayerVisibility {
  buildings: boolean;
  riskPads: boolean;
  roads: boolean;
  drainage: boolean;
  rain: boolean;
  labels: boolean;
  safeRoute: boolean;
  wireframe: boolean;
}

export const DEFAULT_LAYERS: LayerVisibility = {
  buildings: true,
  riskPads: true,
  roads: true,
  drainage: true,
  rain: true,
  labels: true,
  safeRoute: true,
  wireframe: false,
};

export type CameraPresetKey = 'overview' | 'riverfront' | 'topdown' | 'highlands';

export const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { label: string; position: [number, number, number]; target: [number, number, number] }
> = {
  overview: { label: 'Overview', position: [10.5, 7.6, 10.2], target: [0, 0.3, 0.4] },
  riverfront: { label: 'Riverfront', position: [-6.8, 3.8, 7.6], target: [-2.6, 0.3, 2.5] },
  topdown: { label: 'Top GIS', position: [0.01, 14.5, 1.8], target: [0, 0, 0.4] },
  highlands: { label: 'Highlands', position: [-7.5, 6.2, -6.5], target: [-2.2, 0.6, -1.6] },
};

export interface ZoneLayout {
  code: string;
  x: number;
  z: number;
  w: number;
  d: number;
  bCount: number;
  maxH: number;
  style: 'commercial' | 'residential' | 'mixed' | 'industrial' | 'greenbelt';
}

export const ZONE_LAYOUTS: ZoneLayout[] = [
  { code: 'ZONE-A', x: -3.2, z: 2.0, w: 3.1, d: 2.8, bCount: 8, maxH: 2.6, style: 'commercial' },
  { code: 'ZONE-B', x: 0.4, z: 2.1, w: 3.1, d: 2.7, bCount: 9, maxH: 1.8, style: 'residential' },
  { code: 'ZONE-C', x: 3.7, z: 0.4, w: 2.8, d: 3.4, bCount: 7, maxH: 2.9, style: 'mixed' },
  { code: 'ZONE-D', x: 0.2, z: -1.7, w: 3.2, d: 2.7, bCount: 6, maxH: 2.1, style: 'industrial' },
  { code: 'ZONE-E', x: -3.4, z: -2.0, w: 3.0, d: 2.9, bCount: 4, maxH: 1.25, style: 'greenbelt' },
];

export interface RoadSegment {
  id: string;
  name: string;
  zoneCode: string;
  x: number;
  z: number;
  length: number;
  width: number;
  rotationY: number;
  elevationM: number;
  isBridge?: boolean;
}

export const ROAD_SEGMENTS: RoadSegment[] = [
  { id: 'r1', name: 'Riverfront Express Rd', zoneCode: 'ZONE-A', x: -1.5, z: 3.45, length: 6.8, width: 0.36, rotationY: 0, elevationM: 4.5 },
  { id: 'r2', name: 'Canal Bridge Connector', zoneCode: 'ZONE-A', x: -3.2, z: 4.15, length: 1.9, width: 0.34, rotationY: Math.PI / 2, elevationM: 5.2, isBridge: true },
  { id: 'r3', name: 'South Basin Underpass', zoneCode: 'ZONE-B', x: 0.4, z: 0.65, length: 3.6, width: 0.34, rotationY: 0, elevationM: 5.6 },
  { id: 'r4', name: 'Central Spine Avenue', zoneCode: 'ZONE-C', x: 2.15, z: 0.6, length: 6.2, width: 0.36, rotationY: Math.PI / 2, elevationM: 8.2 },
  { id: 'r5', name: 'East Tech Arterial', zoneCode: 'ZONE-D', x: 0.2, z: -0.25, length: 3.5, width: 0.32, rotationY: 0, elevationM: 10.6 },
  { id: 'r6', name: 'Highland Ridge Bypass', zoneCode: 'ZONE-E', x: -1.6, z: -3.2, length: 7.4, width: 0.34, rotationY: 0, elevationM: 16.5 },
  { id: 'r7', name: 'North-South Corridor', zoneCode: 'ZONE-E', x: -1.55, z: -0.2, length: 6.8, width: 0.34, rotationY: Math.PI / 2, elevationM: 11.2 },
];

export interface DrainagePipe {
  id: string;
  zoneCode: string;
  points: Array<[number, number, number]>;
}

export const DRAINAGE_PIPES: DrainagePipe[] = [
  { id: 'd1', zoneCode: 'ZONE-E', points: [[-3.4, 0.25, -2.0], [-2.2, 0.18, 0.2], [-3.0, 0.08, 3.6]] },
  { id: 'd2', zoneCode: 'ZONE-D', points: [[0.2, 0.22, -1.7], [0.4, 0.12, 1.5], [0.4, 0.06, 3.9]] },
  { id: 'd3', zoneCode: 'ZONE-C', points: [[3.7, 0.19, 0.4], [2.4, 0.12, 2.2], [1.6, 0.06, 3.9]] },
  { id: 'd4', zoneCode: 'ZONE-A', points: [[-4.4, 0.12, 1.2], [-3.8, 0.08, 2.8], [-3.6, 0.05, 4.0]] },
];

export const SAFE_ROUTE_POINTS: Array<[number, number, number]> = [
  [-4.2, 0.42, 2.1],
  [-1.55, 0.52, 0.4],
  [-1.55, 0.68, -1.7],
  [0.2, 0.72, -3.2],
  [-3.4, 0.88, -3.2],
];

/** Continuous heightfield (world units) rising from riverfront (z=+5) to highlands (z=-4) */
export function sampleTerrainHeight(x: number, z: number): number {
  const riverTrough = z > 3.55 ? -0.32 * Math.min(1, (z - 3.55) / 1.4) : 0;
  const northSlope = Math.max(0, (3.2 - z) / 8.0) * 0.62;
  const ridge = Math.max(0, (-x - 1.2) / 5.0) * Math.max(0, (0.5 - z) / 5.0) * 0.28;
  const undulation = Math.sin(x * 0.45) * Math.cos(z * 0.45) * 0.03;
  return riverTrough + northSlope + ridge + undulation;
}

/** World water surface height derived from rainfall (mm) */
export function rainfallToWaterY(rainfallMm: number): number {
  return -0.14 + Math.min(1, Math.max(0, rainfallMm / 200)) * 0.52;
}

/** Approximate water level in meters (for comparing against road elevationM) */
export function rainfallToWaterLevelM(rainfallMm: number): number {
  return Number((2.2 + (rainfallMm / 200) * 5.8).toFixed(2));
}

export function getRoadStatus(
  road: RoadSegment,
  rainfallMm: number
): { status: 'Open' | 'Caution' | 'Flooded'; marginM: number } {
  const waterM = rainfallToWaterLevelM(rainfallMm);
  const marginM = Number((road.elevationM - waterM).toFixed(2));
  if (marginM <= 0) return { status: 'Flooded', marginM };
  if (marginM <= 1.1) return { status: 'Caution', marginM };
  return { status: 'Open', marginM };
}

/** Recompute zone risk live as user adjusts rainfall & duration sliders */
export function computeDynamicZone(zone: Zone, rainfallMm: number, durationHours: number): Zone {
  const intensity = rainfallMm / Math.max(durationHours, 0.5);
  const score = Math.min(
    98,
    Math.max(
      5,
      Math.round(
        (Math.min(1, rainfallMm / 180) * 38 +
          Math.min(1, intensity / 60) * 14 +
          Math.max(0, (20 - zone.elevation) / 20) * 20 +
          Math.max(0, (100 - zone.drainage_capacity) / 100) * 14 +
          Math.max(0, (2000 - zone.distance_to_water_m) / 2000) * 10 +
          Math.max(0, (6 - zone.slope_deg) / 6) * 4) *
          10
      ) / 10
    )
  );
  const risk_category: RiskCategory = classifyRisk(score);
  const latest_water_level_m = Number(
    Math.max(0.25, (rainfallToWaterLevelM(rainfallMm) / Math.max(zone.elevation * 0.45, 1.4))).toFixed(2)
  );
  return {
    ...zone,
    latest_rainfall_mm: rainfallMm,
    latest_water_level_m,
    risk_score: score,
    risk_category,
  };
}
