export type RiskCategory = 'Low' | 'Moderate' | 'High' | 'Critical';

export interface City {
  id: string;
  city_name: string;
  state_name: string;
  country: string;
  description: string;
  center_lat: number;
  center_lng: number;
  is_demo: boolean;
  zone_count: number;
}

export interface Zone {
  id: string;
  city_id: string;
  zone_code: string;
  zone_name: string;
  zone_type: string;
  elevation: number;
  slope_deg: number;
  drainage_capacity: number;
  distance_to_water_m: number;
  land_cover: string;
  population_est: number;
  latest_rainfall_mm: number;
  latest_water_level_m: number;
  risk_score: number;
  risk_category: RiskCategory;
}

export interface EnvironmentalPoint {
  time: string;
  rainfall_mm: number;
  water_level_m: number;
  drainage_load_pct: number;
}

export interface Scenario {
  id: string;
  city_id: string;
  scenario_name: string;
  scenario_type: string;
  rainfall_mm: number;
  duration_hours: number;
  simulation_status: string;
  affected_zones: number;
  max_risk_score: number;
  created_at: string;
  data_source: string;
}

export interface Prediction {
  zone_id?: string | null;
  zone_name?: string | null;
  risk_score: number;
  risk_category: RiskCategory;
  estimated_water_depth_m: number;
  model_name: string;
  model_version: string;
  data_source: string;
  disclaimer: string;
  feature_importance: Record<string, number>;
  recommended_actions: string[];
}

export interface SimulationRun {
  simulation_id: string;
  scenario_id: string;
  scenario_name: string;
  status: string;
  rainfall_mm: number;
  duration_hours: number;
  overall_risk: RiskCategory;
  affected_zone_count: number;
  estimated_roads_affected: number;
  predictions: Prediction[];
  data_source: string;
  executed_at: string;
}

export interface RouteOption {
  route_id: string;
  name: string;
  distance_km: number;
  estimated_time_min: number;
  risk_level: RiskCategory;
  risk_score: number;
  status: string;
  waypoints: string[];
  is_recommended: boolean;
}

export interface DashboardData {
  city: City;
  total_zones: number;
  total_simulations: number;
  high_risk_zones: number;
  active_alerts: number;
  avg_risk_score: number;
  data_source: string;
  supabase_connected: boolean;
  environmental_series: EnvironmentalPoint[];
  recent_simulations: Scenario[];
  zones: Zone[];
}
