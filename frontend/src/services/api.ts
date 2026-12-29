import type {
  DashboardData,
  Prediction,
  RiskCategory,
  RouteOption,
  Scenario,
  SimulationRun,
  Zone,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) || 'http://localhost:8000';

export const classifyRisk = (score: number): RiskCategory => {
  if (score >= 80) return 'Critical';
  if (score >= 60) return 'High';
  if (score >= 35) return 'Moderate';
  return 'Low';
};

export const FALLBACK_ZONES: Zone[] = [
  {
    id: '22222222-2222-2222-2222-222222222201',
    city_id: '11111111-1111-1111-1111-111111111101',
    zone_code: 'ZONE-A',
    zone_name: 'Zone A - Riverfront Core',
    zone_type: 'commercial',
    elevation: 4.2,
    slope_deg: 1.1,
    drainage_capacity: 42,
    distance_to_water_m: 140,
    land_cover: 'impervious_urban',
    population_est: 48500,
    latest_rainfall_mm: 118.5,
    latest_water_level_m: 2.45,
    risk_score: 82.4,
    risk_category: 'Critical',
  },
  {
    id: '22222222-2222-2222-2222-222222222202',
    city_id: '11111111-1111-1111-1111-111111111101',
    zone_code: 'ZONE-B',
    zone_name: 'Zone B - South Basin',
    zone_type: 'residential',
    elevation: 5.8,
    slope_deg: 1.8,
    drainage_capacity: 51,
    distance_to_water_m: 380,
    land_cover: 'dense_residential',
    population_est: 62300,
    latest_rainfall_mm: 96.2,
    latest_water_level_m: 1.82,
    risk_score: 68.1,
    risk_category: 'High',
  },
  {
    id: '22222222-2222-2222-2222-222222222203',
    city_id: '11111111-1111-1111-1111-111111111101',
    zone_code: 'ZONE-C',
    zone_name: 'Zone C - Central Transit Hub',
    zone_type: 'mixed',
    elevation: 8.5,
    slope_deg: 2.4,
    drainage_capacity: 68,
    distance_to_water_m: 820,
    land_cover: 'mixed_urban',
    population_est: 39100,
    latest_rainfall_mm: 74,
    latest_water_level_m: 1.12,
    risk_score: 48.6,
    risk_category: 'Moderate',
  },
  {
    id: '22222222-2222-2222-2222-222222222204',
    city_id: '11111111-1111-1111-1111-111111111101',
    zone_code: 'ZONE-D',
    zone_name: 'Zone D - East Tech Park',
    zone_type: 'industrial',
    elevation: 11.4,
    slope_deg: 3.2,
    drainage_capacity: 74,
    distance_to_water_m: 1250,
    land_cover: 'urban_commercial',
    population_est: 27400,
    latest_rainfall_mm: 58.4,
    latest_water_level_m: 0.78,
    risk_score: 36.2,
    risk_category: 'Moderate',
  },
  {
    id: '22222222-2222-2222-2222-222222222205',
    city_id: '11111111-1111-1111-1111-111111111101',
    zone_code: 'ZONE-E',
    zone_name: 'Zone E - North Highlands',
    zone_type: 'greenbelt',
    elevation: 18.6,
    slope_deg: 5.4,
    drainage_capacity: 88,
    distance_to_water_m: 2100,
    land_cover: 'vegetation_park',
    population_est: 14200,
    latest_rainfall_mm: 42,
    latest_water_level_m: 0.45,
    risk_score: 18.5,
    risk_category: 'Low',
  },
];

export const FALLBACK_DASHBOARD: DashboardData = {
  city: {
    id: '11111111-1111-1111-1111-111111111101',
    city_name: 'MetroTwin Demo City',
    state_name: 'Tamil Nadu',
    country: 'India',
    description: 'Synthetic coastal-urban digital twin modeled for flood risk & infrastructure simulation research.',
    center_lat: 13.0827,
    center_lng: 80.2707,
    is_demo: true,
    zone_count: 5,
  },
  total_zones: 5,
  total_simulations: 3,
  high_risk_zones: 2,
  active_alerts: 2,
  avg_risk_score: 50.8,
  data_source: 'synthetic_demo_offline',
  supabase_connected: false,
  environmental_series: [
    { time: '08:00', rainfall_mm: 18, water_level_m: 0.42, drainage_load_pct: 28 },
    { time: '10:00', rainfall_mm: 34, water_level_m: 0.68, drainage_load_pct: 44 },
    { time: '12:00', rainfall_mm: 52, water_level_m: 1.05, drainage_load_pct: 61 },
    { time: '14:00', rainfall_mm: 88, water_level_m: 1.64, drainage_load_pct: 79 },
    { time: '16:00', rainfall_mm: 120, water_level_m: 2.45, drainage_load_pct: 92 },
    { time: '18:00', rainfall_mm: 96, water_level_m: 2.12, drainage_load_pct: 84 },
    { time: '20:00', rainfall_mm: 64, water_level_m: 1.48, drainage_load_pct: 66 },
  ],
  recent_simulations: [
    {
      id: '33333333-3333-3333-3333-333333333301',
      city_id: '11111111-1111-1111-1111-111111111101',
      scenario_name: 'Heavy Monsoon Surge (120 mm / 3 hr)',
      scenario_type: 'heavy_rainfall',
      rainfall_mm: 120,
      duration_hours: 3,
      simulation_status: 'completed',
      affected_zones: 3,
      max_risk_score: 84.6,
      created_at: new Date().toISOString(),
      data_source: 'synthetic_demo',
    },
    {
      id: '33333333-3333-3333-3333-333333333302',
      city_id: '11111111-1111-1111-1111-111111111101',
      scenario_name: 'Moderate Urban Shower (65 mm / 2 hr)',
      scenario_type: 'moderate_rainfall',
      rainfall_mm: 65,
      duration_hours: 2,
      simulation_status: 'completed',
      affected_zones: 2,
      max_risk_score: 58.2,
      created_at: new Date().toISOString(),
      data_source: 'synthetic_demo',
    },
    {
      id: '33333333-3333-3333-3333-333333333303',
      city_id: '11111111-1111-1111-1111-111111111101',
      scenario_name: 'Extreme Cloudburst (185 mm / 4 hr)',
      scenario_type: 'extreme_rainfall',
      rainfall_mm: 185,
      duration_hours: 4,
      simulation_status: 'draft',
      affected_zones: 4,
      max_risk_score: 94.1,
      created_at: new Date().toISOString(),
      data_source: 'synthetic_demo',
    },
  ],
  zones: FALLBACK_ZONES,
};

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error(`API error ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function checkBackendHealth(): Promise<{ online: boolean; data_mode?: string; supabase_connected?: boolean }> {
  try {
    const data = await fetchJson<{ backend: string; data_mode: string; supabase_connected: boolean }>('/api/health');
    return { online: data.backend === 'online', data_mode: data.data_mode, supabase_connected: data.supabase_connected };
  } catch {
    return { online: false };
  }
}

export async function getDashboard(): Promise<{ data: DashboardData; backendOnline: boolean }> {
  try {
    const data = await fetchJson<DashboardData>('/api/dashboard');
    return { data, backendOnline: true };
  } catch {
    return { data: FALLBACK_DASHBOARD, backendOnline: false };
  }
}

export async function createAndRunSimulation(params: {
  scenario_name: string;
  rainfall_mm: number;
  duration_hours: number;
}): Promise<SimulationRun> {
  try {
    const scenario = await fetchJson<Scenario>('/api/simulation/create', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return await fetchJson<SimulationRun>('/api/simulation/run', {
      method: 'POST',
      body: JSON.stringify({ scenario_id: scenario.id }),
    });
  } catch {
    // Transparent local demo fallback when FastAPI is not running
    const predictions: Prediction[] = FALLBACK_ZONES.map((z) => {
      const intensity = params.rainfall_mm / Math.max(params.duration_hours, 0.5);
      const score = Math.min(
        98,
        Math.max(
          5,
          Math.round(
            (Math.min(1, params.rainfall_mm / 180) * 38 +
              Math.min(1, intensity / 60) * 14 +
              Math.max(0, (20 - z.elevation) / 20) * 20 +
              Math.max(0, (100 - z.drainage_capacity) / 100) * 14 +
              Math.max(0, (2000 - z.distance_to_water_m) / 2000) * 10 +
              Math.max(0, (6 - z.slope_deg) / 6) * 4) *
              10
          ) / 10
        )
      );
      return {
        zone_id: z.id,
        zone_name: z.zone_name,
        risk_score: score,
        risk_category: classifyRisk(score),
        estimated_water_depth_m: Number(Math.min(2.4, Math.max(0, ((score - 25) / 100) * (params.rainfall_mm / 110) * 1.15)).toFixed(2)),
        model_name: 'heuristic_demo_baseline',
        model_version: '0.1.0-offline',
        data_source: 'synthetic_demo_offline',
        disclaimer: 'Client-side fallback estimate while FastAPI backend is offline.',
        feature_importance: {
          rainfall_volume: 0.34,
          elevation: 0.22,
          drainage_capacity: 0.16,
          rainfall_intensity: 0.13,
          water_proximity: 0.1,
          terrain_slope: 0.05,
        },
        recommended_actions:
          score >= 60
            ? ['Issue low-lying road advisory.', 'Pre-stage drainage pumps.', 'Use Highland Bypass route.']
            : ['Maintain routine monitoring.'],
      };
    });
    const affected = predictions.filter((p) => p.risk_score >= 50).length;
    const maxScore = Math.max(...predictions.map((p) => p.risk_score));
    return {
      simulation_id: `demo-${Date.now()}`,
      scenario_id: `scenario-${Date.now()}`,
      scenario_name: params.scenario_name,
      status: 'completed',
      rainfall_mm: params.rainfall_mm,
      duration_hours: params.duration_hours,
      overall_risk: classifyRisk(maxScore),
      affected_zone_count: affected,
      estimated_roads_affected: affected * 2,
      predictions,
      data_source: 'synthetic_demo_offline',
      executed_at: new Date().toISOString(),
    };
  }
}

export async function analyzeRoutes(params: {
  origin: string;
  destination: string;
  rainfall_mm: number;
}): Promise<RouteOption[]> {
  try {
    return await fetchJson<RouteOption[]>('/api/routes/analyze', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  } catch {
    const p = Math.min(1, params.rainfall_mm / 180);
    return [
      {
        route_id: 'route-direct',
        name: 'Riverfront Express Corridor',
        distance_km: 6.4,
        estimated_time_min: Math.round(14 + p * 22),
        risk_level: classifyRisk(28 + p * 62),
        risk_score: Number((28 + p * 62).toFixed(1)),
        status: params.rainfall_mm > 90 ? 'Avoid - Low Elevation' : 'Caution',
        waypoints: [params.origin, 'Canal Bridge', 'Zone B Underpass', params.destination],
        is_recommended: false,
      },
      {
        route_id: 'route-central',
        name: 'Central Transit Arterial',
        distance_km: 8.1,
        estimated_time_min: Math.round(18 + p * 10),
        risk_level: classifyRisk(18 + p * 42),
        risk_score: Number((18 + p * 42).toFixed(1)),
        status: 'Moderate Exposure',
        waypoints: [params.origin, 'Zone C Hub', 'East Ring Road', params.destination],
        is_recommended: false,
      },
      {
        route_id: 'route-highland',
        name: 'Highland Elevated Bypass',
        distance_km: 9.7,
        estimated_time_min: Math.round(21 + p * 3),
        risk_level: classifyRisk(10 + p * 24),
        risk_score: Number((10 + p * 24).toFixed(1)),
        status: 'Safe Alternative',
        waypoints: [params.origin, 'Zone D Tech Park', 'North Ridge Ave', params.destination],
        is_recommended: true,
      },
    ];
  }
}
