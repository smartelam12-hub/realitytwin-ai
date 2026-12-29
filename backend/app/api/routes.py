from typing import List, Optional
from fastapi import APIRouter, File, HTTPException, UploadFile

from app.core.config import get_settings
from app.database.supabase_client import get_supabase_client
from app.schemas.models import (
    CityOut,
    DashboardOut,
    PredictionOut,
    PredictionRequest,
    RouteAnalyzeRequest,
    RouteOption,
    ScenarioCreate,
    ScenarioOut,
    SimulationRunOut,
    SimulationRunRequest,
    ZoneOut,
)
from app.services.demo_data import (
    DEMO_CITY,
    DEMO_CITY_ID,
    DEMO_ENVIRONMENTAL_SERIES,
    DEMO_ZONES,
    SCENARIOS_STORE,
    SIMULATION_RUNS_STORE,
    compute_baseline_prediction,
    compute_routes,
    create_scenario,
    execute_simulation,
)
from app.services.geo_service import (
    UPLOADED_ENV_RECORDS,
    build_gis_layers,
    validate_and_parse_csv,
)
from ai_engine.prediction.predictor import (
    load_evaluation_metrics,
    predict_with_saved_model,
)

router = APIRouter(prefix="/api", tags=["RealityTwin AI"])


@router.get("/health")
def health_check():
    settings = get_settings()
    sb = get_supabase_client()
    return {
        "backend": "online",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "supabase_configured": settings.supabase_configured,
        "supabase_connected": sb is not None,
        "data_mode": "supabase" if sb is not None else "synthetic_demo",
    }


@router.get("/dashboard", response_model=DashboardOut)
def get_dashboard():
    sb = get_supabase_client()
    high_risk = sum(1 for z in DEMO_ZONES if z.risk_category in ("High", "Critical"))
    avg_risk = round(sum(z.risk_score for z in DEMO_ZONES) / len(DEMO_ZONES), 1)
    recent = list(SCENARIOS_STORE.values())
    recent.sort(key=lambda s: s.created_at, reverse=True)
    return DashboardOut(
        city=DEMO_CITY,
        total_zones=len(DEMO_ZONES),
        total_simulations=len(SCENARIOS_STORE),
        high_risk_zones=high_risk,
        active_alerts=high_risk,
        avg_risk_score=avg_risk,
        data_source="synthetic_demo",
        supabase_connected=sb is not None,
        environmental_series=DEMO_ENVIRONMENTAL_SERIES,
        recent_simulations=recent[:5],
        zones=DEMO_ZONES,
    )


@router.get("/cities", response_model=List[CityOut])
def list_cities():
    return [DEMO_CITY]


@router.get("/cities/{city_id}/zones", response_model=List[ZoneOut])
def list_city_zones(city_id: str):
    if city_id != DEMO_CITY_ID:
        raise HTTPException(status_code=404, detail="City not found in demo dataset")
    return DEMO_ZONES


@router.get("/simulation/scenarios", response_model=List[ScenarioOut])
def list_scenarios():
    items = list(SCENARIOS_STORE.values())
    items.sort(key=lambda s: s.created_at, reverse=True)
    return items


@router.post("/simulation/create", response_model=ScenarioOut, status_code=201)
def create_simulation_scenario(payload: ScenarioCreate):
    return create_scenario(payload)


@router.post("/simulation/run", response_model=SimulationRunOut)
def run_simulation(payload: SimulationRunRequest):
    try:
        return execute_simulation(payload.scenario_id)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/simulation/{simulation_id}", response_model=SimulationRunOut)
def get_simulation(simulation_id: str):
    run = SIMULATION_RUNS_STORE.get(simulation_id)
    if not run:
        raise HTTPException(status_code=404, detail="Simulation run not found")
    return run


@router.post("/ai/predict", response_model=PredictionOut)
def predict_flood_risk(payload: PredictionRequest):
    zone_name = None
    if payload.zone_id:
        match = next((z for z in DEMO_ZONES if z.id == payload.zone_id or z.zone_code == payload.zone_id), None)
        if match:
            zone_name = match.zone_name

    ml_result = predict_with_saved_model(
        rainfall_mm=payload.rainfall_mm,
        duration_hours=payload.duration_hours,
        elevation=payload.elevation,
        slope_deg=payload.slope_deg,
        drainage_capacity=payload.drainage_capacity,
        distance_to_water_m=payload.distance_to_water_m,
    )
    baseline = compute_baseline_prediction(
        rainfall_mm=payload.rainfall_mm,
        duration_hours=payload.duration_hours,
        elevation=payload.elevation,
        slope_deg=payload.slope_deg,
        drainage_capacity=payload.drainage_capacity,
        distance_to_water_m=payload.distance_to_water_m,
        zone_id=payload.zone_id,
        zone_name=zone_name,
    )
    if ml_result is None:
        return baseline

    return PredictionOut(
        zone_id=payload.zone_id,
        zone_name=zone_name,
        risk_score=ml_result["risk_score"],
        risk_category=ml_result["risk_category"],
        estimated_water_depth_m=baseline.estimated_water_depth_m,
        model_name=ml_result["model_name"],
        model_version="1.0.0-trained",
        data_source="trained_model_artifact",
        disclaimer=(
            f"Prediction generated by trained {ml_result['model_name']} "
            f"(class probability={ml_result['confidence']:.2f}). "
            "Water depth remains a simplified terrain approximation."
        ),
        feature_importance=ml_result["feature_importance"],
        recommended_actions=baseline.recommended_actions,
    )


@router.get("/ai/metrics")
def get_ai_metrics():
    return load_evaluation_metrics()


@router.post("/ai/train")
def trigger_model_training():
    try:
        from ai_engine.training.train_models import train_all

        return train_all()
    except ImportError as exc:
        raise HTTPException(
            status_code=503,
            detail=(
                f"Missing ML dependency ({exc}). Install scikit-learn, xgboost, pandas, and joblib "
                "inside backend/ venv, then retry."
            ),
        ) from exc


@router.get("/ai/explain/{zone_code}")
def explain_zone_prediction(zone_code: str):
    zone = next((z for z in DEMO_ZONES if z.zone_code.lower() == zone_code.lower() or z.id == zone_code), None)
    if not zone:
        raise HTTPException(status_code=404, detail="Zone not found")
    pred = compute_baseline_prediction(
        rainfall_mm=zone.latest_rainfall_mm,
        duration_hours=3.0,
        elevation=zone.elevation,
        slope_deg=zone.slope_deg,
        drainage_capacity=zone.drainage_capacity,
        distance_to_water_m=zone.distance_to_water_m,
        zone_id=zone.id,
        zone_name=zone.zone_name,
    )
    return {
        "zone": zone,
        "prediction": pred,
        "explainability_method": "weighted_feature_breakdown (Phase 1 baseline; SHAP planned for Phase 4)",
    }


@router.post("/routes/analyze", response_model=List[RouteOption])
def analyze_routes(payload: RouteAnalyzeRequest):
    return compute_routes(payload.origin, payload.destination, payload.rainfall_mm)


@router.get("/gis/layers")
def get_gis_layers():
    return build_gis_layers()


@router.post("/data/upload")
async def upload_environmental_csv(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are supported in Phase 3.")
    raw = await file.read()
    if len(raw) > 5 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="CSV file exceeds 5 MB limit.")

    result = validate_and_parse_csv(raw)
    valid_records = result.pop("valid_records")
    saved_to_supabase = False

    if valid_records:
        UPLOADED_ENV_RECORDS.extend(valid_records)
        sb = get_supabase_client()
        if sb is not None:
            try:
                db_rows = [
                    {
                        "zone_id": r["zone_id"],
                        "rainfall_mm": r["rainfall_mm"],
                        "duration_hours": r["duration_hours"],
                        "water_level_m": r["water_level_m"],
                        "humidity_pct": r["humidity_pct"],
                        "temperature_c": r["temperature_c"],
                        "observation_time": r["observation_time"],
                        "source_type": "manual_upload",
                    }
                    for r in valid_records
                ]
                sb.table("environmental_data").insert(db_rows).execute()
                saved_to_supabase = True
            except Exception:
                saved_to_supabase = False

    return {
        **result,
        "filename": file.filename,
        "saved_to_supabase": saved_to_supabase,
        "sample_rows": valid_records[:5],
    }


@router.get("/data/records")
def list_environmental_records(zone_code: Optional[str] = None):
    records = UPLOADED_ENV_RECORDS
    if zone_code:
        records = [r for r in records if r["zone_code"].upper() == zone_code.upper()]
    return {"count": len(records), "records": records[-50:][::-1]}
