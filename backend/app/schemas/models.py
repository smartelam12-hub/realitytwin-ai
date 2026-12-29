from datetime import datetime
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

RiskCategory = Literal["Low", "Moderate", "High", "Critical"]


class ZoneOut(BaseModel):
    id: str
    city_id: str
    zone_code: str
    zone_name: str
    zone_type: str
    elevation: float
    slope_deg: float
    drainage_capacity: float
    distance_to_water_m: float
    land_cover: str
    population_est: int
    latest_rainfall_mm: float = 0.0
    latest_water_level_m: float = 0.0
    risk_score: float = 0.0
    risk_category: RiskCategory = "Low"


class CityOut(BaseModel):
    id: str
    city_name: str
    state_name: str
    country: str
    description: str
    center_lat: float
    center_lng: float
    is_demo: bool = True
    zone_count: int = 0


class ScenarioCreate(BaseModel):
    city_id: str = "11111111-1111-1111-1111-111111111101"
    scenario_name: str = Field(..., min_length=3, max_length=120)
    scenario_type: str = "heavy_rainfall"
    rainfall_mm: float = Field(..., ge=0, le=600)
    duration_hours: float = Field(..., gt=0, le=72)
    target_zone_ids: List[str] = Field(default_factory=list)
    description: Optional[str] = None


class ScenarioOut(BaseModel):
    id: str
    city_id: str
    scenario_name: str
    scenario_type: str
    rainfall_mm: float
    duration_hours: float
    simulation_status: str
    affected_zones: int
    max_risk_score: float
    created_at: datetime
    data_source: str = "synthetic_demo"


class PredictionRequest(BaseModel):
    zone_id: Optional[str] = None
    rainfall_mm: float = Field(..., ge=0, le=600)
    duration_hours: float = Field(..., gt=0, le=72)
    elevation: float = Field(default=6.0, ge=0, le=500)
    slope_deg: float = Field(default=1.5, ge=0, le=60)
    drainage_capacity: float = Field(default=55.0, ge=5, le=100)
    distance_to_water_m: float = Field(default=350.0, ge=0, le=10000)


class PredictionOut(BaseModel):
    zone_id: Optional[str] = None
    zone_name: Optional[str] = None
    risk_score: float
    risk_category: RiskCategory
    estimated_water_depth_m: float
    model_name: str
    model_version: str
    data_source: str
    disclaimer: str
    feature_importance: Dict[str, float]
    recommended_actions: List[str]


class SimulationRunRequest(BaseModel):
    scenario_id: str


class SimulationRunOut(BaseModel):
    simulation_id: str
    scenario_id: str
    scenario_name: str
    status: str
    rainfall_mm: float
    duration_hours: float
    overall_risk: RiskCategory
    affected_zone_count: int
    estimated_roads_affected: int
    predictions: List[PredictionOut]
    data_source: str = "synthetic_demo"
    executed_at: datetime


class RouteAnalyzeRequest(BaseModel):
    origin: str = "Zone A - Riverfront Core"
    destination: str = "Zone E - North Highlands"
    rainfall_mm: float = Field(default=120.0, ge=0, le=600)


class RouteOption(BaseModel):
    route_id: str
    name: str
    distance_km: float
    estimated_time_min: float
    risk_level: RiskCategory
    risk_score: float
    status: str
    waypoints: List[str]
    is_recommended: bool


class DashboardOut(BaseModel):
    city: CityOut
    total_zones: int
    total_simulations: int
    high_risk_zones: int
    active_alerts: int
    avg_risk_score: float
    data_source: str
    supabase_connected: bool
    environmental_series: List[Dict[str, object]]
    recent_simulations: List[ScenarioOut]
    zones: List[ZoneOut]
