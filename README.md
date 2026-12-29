# RealityTwin AI

**Intelligent Real-World Digital Twin & Predictive Simulation Platform**  
*M.Sc. Computer Science Final Year Major Project — Primary Use Case: Urban Flood & Infrastructure Simulation*

> **Research Disclaimer:** Phase 1 runs on clearly labeled synthetic demo data (`synthetic_demo`) with a deterministic baseline scoring function. No real-world flood warning claims or unverified ML accuracy metrics are made.

## Project Structure

```text
RealityTwin-AI/
├── frontend/     # React + TypeScript + Vite + Tailwind CSS + Three.js/R3F + Recharts
├── backend/      # Python FastAPI + Pydantic + Supabase client + AI/Simulation modules
├── database/     # Supabase PostgreSQL + PostGIS schema, RLS policies & seed data
└── docs/         # Architecture, API documentation & research methodology
```

## Quick Start (Windows PowerShell)

### 1. Backend (FastAPI)
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```
- API Root: `http://localhost:8000`
- Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/health`

### 2. Frontend (React + Vite)
```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```
- Web App: `http://localhost:5173`

### 3. Supabase Database (Optional for Phase 1 Demo Mode)
1. Create a new Supabase project named `RealityTwin-AI`.
2. Open SQL Editor and run in order:
   - `database/schema.sql`
   - `database/policies.sql`
   - `database/seed.sql`
3. Copy your project URL and publishable/anon key into `frontend/.env`.
4. Copy your project URL and service-role key into `backend/.env` (**never** commit or put the service-role key in frontend code).

## Development Roadmap
- [x] **Phase 1:** Project foundation, FastAPI API, Supabase PostGIS schema & RLS, Auth, Dashboard & 3D Demo City preview
- [x] **Phase 2:** Enhanced 3D Digital Twin (elevation heightfield, flood-reactive roads, drainage layer, rain particles, camera presets)
- [x] **Phase 3:** Environmental & GIS Data Intelligence (MapLibre GL JS explorer, GeoJSON API, validated CSV upload to Supabase)
- [x] **Phase 4:** AI Prediction Engine (Random Forest vs XGBoost training pipeline, real held-out metrics, confusion matrix, live predictor)
- [x] **Phase 5:** Dynamic Scenario Comparison Laboratory & Time-Step 3D Flood Replay
- [x] **Phase 6 & 7:** Route Intelligence, Reports Center (PDF/CSV/JSON export), Admin Panel & Security Checklist
