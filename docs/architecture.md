# RealityTwin AI — System Architecture

## High-Level Layers

1. **Presentation Layer (`frontend/`)**
   - React 18 + TypeScript + Vite + Tailwind CSS v4
   - **Three.js / React Three Fiber** for the interactive 3D Digital Twin city scene
   - **MapLibre GL JS** (Phase 3) for 2D geographic/GIS layer inspection
   - **Recharts** for environmental trends, feature importance, and scenario comparisons

2. **API & Simulation Layer (`backend/`)**
   - **FastAPI** serving REST endpoints (and WebSocket progress updates in Phase 5)
   - **Modular AI Engine (`ai_engine/`)** for preprocessing, model training, inference, and explainability
   - **Simulation Engine (`simulation/`)** separating rainfall, terrain, flood approximation, and impact summary

3. **Data Layer (`database/` — Supabase PostgreSQL + PostGIS)**
   - PostGIS geometry columns with GIST spatial indexes
   - Row Level Security (RLS) enabled on every table in `public`
   - Server-side `service_role` reserved exclusively for the FastAPI backend

## Security Design
- Frontend only receives `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Role checks never trust editable `user_metadata`; admin operations check `public.profiles.role` managed via `service_role`.
- RLS policies use explicit `TO authenticated` / `TO anon` clauses and include both `USING` and `WITH CHECK` on updates.
