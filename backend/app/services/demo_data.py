from datetime import datetime, timezone
from typing import Dict, List
import uuid

from app.schemas.models import (
    CityOut,
    PredictionOut,
    RiskCategory,
    RouteOption,
    ScenarioCreate,
    ScenarioOut,
    SimulationRunOut,
    ZoneOut,
)

DEMO_CITY_ID = "11111111-1111-1111-1111-111111111101"

DEMO_CITY = CityOut(
    id=DEMO_CITY_ID,
    city_name="MetroTwin Demo City",
    state_name="Tamil Nadu",
    country="India",
    description="Synthetic coastal-urban digital twin modeled for flood risk & infrastructure simulation research.",
    center_lat=13.0827,
    center_lng=80.2707,
    is_demo=True,
    zone_count=5,
)


def classify_risk(score: float) -> RiskCategory:
    if score >= 80:
        return "Critical"
    if score >= 60:
        return "High"
    if score >= 35:
        return "Moderate"
    return "Low"


def compute_baseline_prediction(
    rainfall_mm: float,
    duration_hours: float,
    elevation: float,
    slope_deg: float,
    drainage_capacity: float,
    distance_to_water_m: float,
    zone_id: str | None = None,
    zone_name: str | None = None,
) -> PredictionOut:
    """
    Transparent Phase 1 heuristic baseline for flood susceptibility demo.
    Replaced by trained Random Forest / XGBoost models in Phase 4.
    """
    intensity = rainfall_mm / max(duration_hours, 0.5)
    rain_factor = min(1.0, rainfall_mm / 180.0) * 38.0
    intensity_factor = min(1.0, intensity / 60.0) * 14.0
    elevation_factor = max(0.0, (20.0 - elevation) / 20.0) * 20.0
    drainage_factor = max(0.0, (100.0 - drainage_capacity) / 100.0) * 14.0
    proximity_factor = max(0.0, (2000.0 - distance_to_water_m) / 2000.0) * 10.0
    slope_factor = max(0.0, (6.0 - slope_deg) / 6.0) * 4.0

    score = round(min(98.0, max(5.0, rain_factor + intensity_factor + elevation_factor + drainage_factor + proximity_factor + slope_factor)), 1)
    category = classify_risk(score)

    # Simplified terrain approximation (NOT a validated hydraulic water depth model)
    raw_depth = max(0.0, (score - 25.0) / 100.0 * (rainfall_mm / 110.0) * 1.15)
    estimated_depth_m = round(min(2.4, raw_depth), 2)

    actions: List[str] = []
    if category in ("Critical", "High"):
        actions = [
            "Issue zone-level advisory for low-lying road underpasses.",
            "Pre-stage stormwater pumps near primary drainage outfalls.",
            "Reroute emergency traffic toward higher-elevation corridors.",
        ]
    elif category == "Moderate":
        actions = [
            "Increase water-level sensor polling interval to 5 minutes.",
            "Inspect stormwater grate clearance along arterial roads.",
        ]
    else:
        actions = [
            "Maintain routine monitoring; no immediate intervention needed.",
            "Keep corridor available as a safe alternative evacuation route.",
        ]

    return PredictionOut(
        zone_id=zone_id,
        zone_name=zone_name,
        risk_score=score,
        risk_category=category,
        estimated_water_depth_m=estimated_depth_m,
        model_name="heuristic_demo_baseline",
        model_version="0.1.0-phase1",
        data_source="synthetic_demo",
        disclaimer=(
            "Illustrative Phase 1 baseline estimate using synthetic demo parameters. "
            "Not a trained ML prediction or official flood warning."
        ),
        feature_importance={
            "rainfall_volume": 0.34,
            "elevation": 0.22,
            "drainage_capacity": 0.16,
            "rainfall_intensity": 0.13,
            "water_proximity": 0.10,
            "terrain_slope": 0.05,
        },
        recommended_actions=actions,
    )


def _initial_zones() -> List[ZoneOut]:
    raw = [
        ("22222222-2222-2222-2222-222222222201", "ZONE-A", "Zone A - Riverfront Core", "commercial", 4.2, 1.1, 42.0, 140.0, "impervious_urban", 48500, 118.5, 2.45),
        ("22222222-2222-2222-2222-222222222202", "ZONE-B", "Zone B - South Basin", "residential", 5.8, 1.8, 51.0, 380.0, "dense_residential", 62300, 96.2, 1.82),
        ("22222222-2222-2222-2222-222222222203", "ZONE-C", "Zone C - Central Transit Hub", "mixed", 8.5, 2.4, 68.0, 820.0, "mixed_urban", 39100, 74.0, 1.12),
        ("22222222-2222-2222-2222-222222222204", "ZONE-D", "Zone D - East Tech Park", "industrial", 11.4, 3.2, 74.0, 1250.0, "urban_commercial", 27400, 58.4, 0.78),
        ("22222222-2222-2222-2222-222222222205", "ZONE-E", "Zone E - North Highlands", "greenbelt", 18.6, 5.4, 88.0, 2100.0, "vegetation_park", 14200, 42.0, 0.45),
    ]
    zones: List[ZoneOut] = []
    for zid, code, name, ztype, elev, slope, drain, dist, cover, pop, rain, wlvl in raw:
        pred = compute_baseline_prediction(rain, 3.0, elev, slope, drain, dist, zid, name)
        zones.append(
            ZoneOut(
                id=zid,
                city_id=DEMO_CITY_ID,
                zone_code=code,
                zone_name=name,
                zone_type=ztype,
                elevation=elev,
                slope_deg=slope,
                drainage_capacity=drain,
                distance_to_water_m=dist,
                land_cover=cover,
                population_est=pop,
                latest_rainfall_mm=rain,
                latest_water_level_m=wlvl,
                risk_score=pred.risk_score,
                risk_category=pred.risk_category,
            )
        )
    return zones


DEMO_ZONES: List[ZoneOut] = _initial_zones()

DEMO_ENVIRONMENTAL_SERIES: List[Dict[str, object]] = [
    {"time": "08:00", "rainfall_mm": 18, "water_level_m": 0.42, "drainage_load_pct": 28},
    {"time": "10:00", "rainfall_mm": 34, "water_level_m": 0.68, "drainage_load_pct": 44},
    {"time": "12:00", "rainfall_mm": 52, "water_level_m": 1.05, "drainage_load_pct": 61},
    {"time": "14:00", "rainfall_mm": 88, "water_level_m": 1.64, "drainage_load_pct": 79},
    {"time": "16:00", "rainfall_mm": 120, "water_level_m": 2.45, "drainage_load_pct": 92},
    {"time": "18:00", "rainfall_mm": 96, "water_level_m": 2.12, "drainage_load_pct": 84},
    {"time": "20:00", "rainfall_mm": 64, "water_level_m": 1.48, "drainage_load_pct": 66},
]

SCENARIOS_STORE: Dict[str, ScenarioOut] = {
    "33333333-3333-3333-3333-333333333301": ScenarioOut(
        id="33333333-3333-3333-3333-333333333301",
        city_id=DEMO_CITY_ID,
        scenario_name="Heavy Monsoon Surge (120 mm / 3 hr)",
        scenario_type="heavy_rainfall",
        rainfall_mm=120.0,
        duration_hours=3.0,
        simulation_status="completed",
        affected_zones=3,
        max_risk_score=84.6,
        created_at=datetime.now(timezone.utc),
    ),
    "33333333-3333-3333-3333-333333333302": ScenarioOut(
        id="33333333-3333-3333-3333-333333333302",
        city_id=DEMO_CITY_ID,
        scenario_name="Moderate Urban Shower (65 mm / 2 hr)",
        scenario_type="moderate_rainfall",
        rainfall_mm=65.0,
        duration_hours=2.0,
        simulation_status="completed",
        affected_zones=2,
        max_risk_score=58.2,
        created_at=datetime.now(timezone.utc),
    ),
    "33333333-3333-3333-3333-333333333303": ScenarioOut(
        id="33333333-3333-3333-3333-333333333303",
        city_id=DEMO_CITY_ID,
        scenario_name="Extreme Cloudburst (185 mm / 4 hr)",
        scenario_type="extreme_rainfall",
        rainfall_mm=185.0,
        duration_hours=4.0,
        simulation_status="draft",
        affected_zones=4,
        max_risk_score=94.1,
        created_at=datetime.now(timezone.utc),
    ),
}

SIMULATION_RUNS_STORE: Dict[str, SimulationRunOut] = {}


def create_scenario(payload: ScenarioCreate) -> ScenarioOut:
    sid = str(uuid.uuid4())
    preds = [
        compute_baseline_prediction(
            rainfall_mm=payload.rainfall_mm,
            duration_hours=payload.duration_hours,
            elevation=z.elevation,
            slope_deg=z.slope_deg,
            drainage_capacity=z.drainage_capacity,
            distance_to_water_m=z.distance_to_water_m,
            zone_id=z.id,
            zone_name=z.zone_name,
        )
        for z in DEMO_ZONES
    ]
    affected = sum(1 for p in preds if p.risk_score >= 50)
    max_score = max((p.risk_score for p in preds), default=0.0)
    scenario = ScenarioOut(
        id=sid,
        city_id=payload.city_id,
        scenario_name=payload.scenario_name,
        scenario_type=payload.scenario_type,
        rainfall_mm=payload.rainfall_mm,
        duration_hours=payload.duration_hours,
        simulation_status="pending",
        affected_zones=affected,
        max_risk_score=max_score,
        created_at=datetime.now(timezone.utc),
    )
    SCENARIOS_STORE[sid] = scenario
    return scenario


def execute_simulation(scenario_id: str) -> SimulationRunOut:
    scenario = SCENARIOS_STORE.get(scenario_id)
    if not scenario:
        raise KeyError(f"Scenario {scenario_id} not found")

    predictions = [
        compute_baseline_prediction(
            rainfall_mm=scenario.rainfall_mm,
            duration_hours=scenario.duration_hours,
            elevation=z.elevation,
            slope_deg=z.slope_deg,
            drainage_capacity=z.drainage_capacity,
            distance_to_water_m=z.distance_to_water_m,
            zone_id=z.id,
            zone_name=z.zone_name,
        )
        for z in DEMO_ZONES
    ]
    affected_count = sum(1 for p in predictions if p.risk_score >= 50)
    max_score = max((p.risk_score for p in predictions), default=0.0)
    overall_risk = classify_risk(max_score)
    roads_affected = max(0, int(affected_count * 2 + (1 if scenario.rainfall_mm > 100 else 0)))

    run_id = str(uuid.uuid4())
    result = SimulationRunOut(
        simulation_id=run_id,
        scenario_id=scenario.id,
        scenario_name=scenario.scenario_name,
        status="completed",
        rainfall_mm=scenario.rainfall_mm,
        duration_hours=scenario.duration_hours,
        overall_risk=overall_risk,
        affected_zone_count=affected_count,
        estimated_roads_affected=roads_affected,
        predictions=predictions,
        data_source="synthetic_demo",
        executed_at=datetime.now(timezone.utc),
    )
    scenario.simulation_status = "completed"
    scenario.affected_zones = affected_count
    scenario.max_risk_score = max_score
    SIMULATION_RUNS_STORE[run_id] = result
    return result


def compute_routes(origin: str, destination: str, rainfall_mm: float) -> List[RouteOption]:
    rain_penalty = min(1.0, rainfall_mm / 180.0)
    direct_risk = round(min(96.0, 28.0 + rain_penalty * 62.0), 1)
    central_risk = round(min(82.0, 18.0 + rain_penalty * 42.0), 1)
    bypass_risk = round(min(48.0, 10.0 + rain_penalty * 24.0), 1)

    return [
        RouteOption(
            route_id="route-direct-river",
            name="Riverfront Express Corridor",
            distance_km=6.4,
            estimated_time_min=round(14 + rain_penalty * 22, 0),
            risk_level=classify_risk(direct_risk),
            risk_score=direct_risk,
            status="Avoid - Low Elevation" if direct_risk >= 60 else "Caution",
            waypoints=[origin, "Canal Bridge", "Zone B Underpass", destination],
            is_recommended=False,
        ),
        RouteOption(
            route_id="route-central-hub",
            name="Central Transit Arterial",
            distance_km=8.1,
            estimated_time_min=round(18 + rain_penalty * 10, 0),
            risk_level=classify_risk(central_risk),
            risk_score=central_risk,
            status="Moderate Exposure" if central_risk >= 35 else "Open",
            waypoints=[origin, "Zone C Hub", "East Ring Road", destination],
            is_recommended=bypass_risk > central_risk,
        ),
        RouteOption(
            route_id="route-highland-bypass",
            name="Highland Elevated Bypass",
            distance_km=9.7,
            estimated_time_min=round(21 + rain_penalty * 3, 0),
            risk_level=classify_risk(bypass_risk),
            risk_score=bypass_risk,
            status="Safe Alternative",
            waypoints=[origin, "Zone D Tech Park", "North Ridge Ave", destination],
            is_recommended=True,
        ),
    ]
