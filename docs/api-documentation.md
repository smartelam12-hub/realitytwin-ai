# RealityTwin AI — API Documentation (Phase 1)

Base URL: `http://localhost:8000`  
Interactive OpenAPI docs: `http://localhost:8000/docs`

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/` | Service banner and doc links |
| `GET` | `/api/health` | Backend status and Supabase connectivity |
| `GET` | `/api/dashboard` | Dashboard KPIs, environmental series, zones, recent scenarios |
| `GET` | `/api/cities` | List available cities |
| `GET` | `/api/cities/{city_id}/zones` | List zones for a city |
| `GET` | `/api/simulation/scenarios` | List saved simulation scenarios |
| `POST` | `/api/simulation/create` | Create a new rainfall scenario |
| `POST` | `/api/simulation/run` | Execute a scenario and return zone predictions |
| `GET` | `/api/simulation/{simulation_id}` | Fetch completed simulation run details |
| `POST` | `/api/ai/predict` | Compute baseline risk prediction for custom parameters |
| `GET` | `/api/ai/explain/{zone_code}` | Return zone risk score and baseline feature breakdown |
| `POST` | `/api/routes/analyze` | Rank 3 corridors under rainfall exposure |
