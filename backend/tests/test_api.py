from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_root():
    res = client.get("/")
    assert res.status_code == 200
    assert res.json()["project"] == "RealityTwin AI"


def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["backend"] == "online"
    assert "data_mode" in body


def test_dashboard():
    res = client.get("/api/dashboard")
    assert res.status_code == 200
    body = res.json()
    assert body["total_zones"] == 5
    assert body["data_source"] == "synthetic_demo"
    assert len(body["zones"]) == 5


def test_create_and_run_simulation():
    create_res = client.post(
        "/api/simulation/create",
        json={
            "scenario_name": "Pytest Heavy Rain 135mm",
            "rainfall_mm": 135,
            "duration_hours": 3,
        },
    )
    assert create_res.status_code == 201
    scenario_id = create_res.json()["id"]

    run_res = client.post("/api/simulation/run", json={"scenario_id": scenario_id})
    assert run_res.status_code == 200
    run_body = run_res.json()
    assert run_body["status"] == "completed"
    assert len(run_body["predictions"]) == 5


def test_ai_predict():
    res = client.post(
        "/api/ai/predict",
        json={
            "rainfall_mm": 120,
            "duration_hours": 3,
            "elevation": 4.2,
            "slope_deg": 1.1,
            "drainage_capacity": 42,
            "distance_to_water_m": 140,
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert 0 <= body["risk_score"] <= 100
    assert body["risk_category"] in {"Low", "Moderate", "High", "Critical"}


def test_routes_analyze():
    res = client.post(
        "/api/routes/analyze",
        json={"origin": "Zone A", "destination": "Zone E", "rainfall_mm": 140},
    )
    assert res.status_code == 200
    routes = res.json()
    assert len(routes) == 3
    assert any(r["is_recommended"] for r in routes)
