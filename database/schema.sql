-- ============================================================================
-- RealityTwin AI: Complete Initial Database Schema (PostgreSQL + PostGIS)
-- Run in Supabase SQL Editor on a fresh project named "RealityTwin-AI"
-- ============================================================================

-- 1. Enable PostGIS in the `extensions` schema (avoids Supabase's rls_auto_enable
--    event trigger failing on PostGIS-owned `public.spatial_ref_sys`).
CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS postgis WITH SCHEMA extensions;

-- Ensure geometry types resolve in this session
SET search_path TO public, extensions;

-- 2. Profiles (extends auth.users; role is NEVER trusted from user_metadata)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin', 'researcher')),
    organization TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Cities
CREATE TABLE IF NOT EXISTS public.cities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_name TEXT NOT NULL,
    state_name TEXT,
    country TEXT NOT NULL DEFAULT 'India',
    description TEXT,
    center_lat DOUBLE PRECISION,
    center_lng DOUBLE PRECISION,
    boundary GEOMETRY(MULTIPOLYGON, 4326),
    is_demo BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Geographic City Zones
CREATE TABLE IF NOT EXISTS public.zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
    zone_code TEXT NOT NULL,
    zone_name TEXT NOT NULL,
    zone_type TEXT DEFAULT 'mixed' CHECK (zone_type IN ('residential', 'commercial', 'industrial', 'mixed', 'coastal', 'greenbelt')),
    elevation DOUBLE PRECISION,
    slope_deg DOUBLE PRECISION,
    drainage_capacity DOUBLE PRECISION,
    distance_to_water_m DOUBLE PRECISION,
    land_cover TEXT,
    population_est INTEGER,
    boundary GEOMETRY(MULTIPOLYGON, 4326),
    centroid GEOMETRY(POINT, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (city_id, zone_code)
);

-- 5. Environmental Monitoring Records
CREATE TABLE IF NOT EXISTS public.environmental_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
    rainfall_mm DOUBLE PRECISION NOT NULL CHECK (rainfall_mm >= 0),
    duration_hours DOUBLE PRECISION CHECK (duration_hours >= 0),
    water_level_m DOUBLE PRECISION,
    humidity_pct DOUBLE PRECISION CHECK (humidity_pct BETWEEN 0 AND 100),
    temperature_c DOUBLE PRECISION,
    observation_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    source_type TEXT NOT NULL DEFAULT 'synthetic_demo' CHECK (source_type IN ('synthetic_demo', 'sensor_live', 'historical_imd', 'satellite_derived', 'manual_upload')),
    uploaded_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Terrain & DEM References
CREATE TABLE IF NOT EXISTS public.terrain_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
    min_elevation_m DOUBLE PRECISION,
    max_elevation_m DOUBLE PRECISION,
    mean_elevation_m DOUBLE PRECISION,
    mean_slope_deg DOUBLE PRECISION,
    dem_source TEXT NOT NULL DEFAULT 'synthetic_demo',
    resolution_m DOUBLE PRECISION,
    raster_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Urban Infrastructure (Roads, Buildings, Drainage)
CREATE TABLE IF NOT EXISTS public.infrastructure (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    infra_type TEXT NOT NULL CHECK (infra_type IN ('road', 'building', 'bridge', 'drainage', 'hospital', 'shelter', 'substation')),
    criticality TEXT NOT NULL DEFAULT 'medium' CHECK (criticality IN ('low', 'medium', 'high', 'critical')),
    elevation_m DOUBLE PRECISION,
    geometry GEOMETRY(GEOMETRY, 4326),
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Simulation Scenarios
CREATE TABLE IF NOT EXISTS public.simulation_scenarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    city_id UUID NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
    scenario_name TEXT NOT NULL,
    scenario_type TEXT NOT NULL DEFAULT 'heavy_rainfall',
    description TEXT,
    rainfall_mm DOUBLE PRECISION NOT NULL CHECK (rainfall_mm >= 0),
    duration_hours DOUBLE PRECISION NOT NULL CHECK (duration_hours > 0),
    target_zone_ids UUID[] DEFAULT '{}'::uuid[],
    parameters JSONB NOT NULL DEFAULT '{}'::jsonb,
    simulation_status TEXT NOT NULL DEFAULT 'draft' CHECK (simulation_status IN ('draft', 'pending', 'running', 'completed', 'failed')),
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    is_public_demo BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Simulation Execution Runs
CREATE TABLE IF NOT EXISTS public.simulation_runs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    scenario_id UUID NOT NULL REFERENCES public.simulation_scenarios(id) ON DELETE CASCADE,
    run_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'running', 'completed', 'failed')),
    progress_pct INTEGER NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
    execution_ms INTEGER,
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. AI Risk Predictions
CREATE TABLE IF NOT EXISTS public.predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulation_id UUID NOT NULL REFERENCES public.simulation_runs(id) ON DELETE CASCADE,
    zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
    risk_score DOUBLE PRECISION NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
    risk_category TEXT NOT NULL CHECK (risk_category IN ('Low', 'Moderate', 'High', 'Critical')),
    model_name TEXT NOT NULL DEFAULT 'random_forest_baseline',
    model_version TEXT NOT NULL DEFAULT '0.1.0-demo',
    confidence_score DOUBLE PRECISION CHECK (confidence_score BETWEEN 0 AND 1),
    feature_importance JSONB NOT NULL DEFAULT '{}'::jsonb,
    explanation TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Predicted Affected Areas (Spatial Geometries)
CREATE TABLE IF NOT EXISTS public.affected_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulation_id UUID NOT NULL REFERENCES public.simulation_runs(id) ON DELETE CASCADE,
    zone_id UUID NOT NULL REFERENCES public.zones(id) ON DELETE CASCADE,
    affected_geometry GEOMETRY(MULTIPOLYGON, 4326),
    estimated_water_depth_m DOUBLE PRECISION CHECK (estimated_water_depth_m >= 0),
    depth_method TEXT NOT NULL DEFAULT 'simplified_terrain_approximation',
    severity TEXT NOT NULL CHECK (severity IN ('Low', 'Moderate', 'High', 'Critical')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Alternative Route Results
CREATE TABLE IF NOT EXISTS public.route_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulation_id UUID REFERENCES public.simulation_runs(id) ON DELETE CASCADE,
    origin_name TEXT NOT NULL,
    destination_name TEXT NOT NULL,
    algorithm TEXT NOT NULL DEFAULT 'astar_risk_weighted',
    distance_km DOUBLE PRECISION,
    estimated_time_min DOUBLE PRECISION,
    risk_penalty DOUBLE PRECISION,
    route_geometry GEOMETRY(LINESTRING, 4326),
    is_recommended BOOLEAN NOT NULL DEFAULT TRUE,
    created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Generated Reports
CREATE TABLE IF NOT EXISTS public.reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    simulation_id UUID REFERENCES public.simulation_runs(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    report_format TEXT NOT NULL DEFAULT 'pdf' CHECK (report_format IN ('pdf', 'json', 'csv')),
    storage_path TEXT,
    summary TEXT,
    generated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id UUID,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- Spatial & Performance Indexes
-- ============================================================================
CREATE INDEX IF NOT EXISTS cities_boundary_gist_idx ON public.cities USING GIST (boundary);
CREATE INDEX IF NOT EXISTS zones_boundary_gist_idx ON public.zones USING GIST (boundary);
CREATE INDEX IF NOT EXISTS zones_centroid_gist_idx ON public.zones USING GIST (centroid);
CREATE INDEX IF NOT EXISTS infrastructure_geom_gist_idx ON public.infrastructure USING GIST (geometry);
CREATE INDEX IF NOT EXISTS affected_areas_geom_gist_idx ON public.affected_areas USING GIST (affected_geometry);
CREATE INDEX IF NOT EXISTS route_results_geom_gist_idx ON public.route_results USING GIST (route_geometry);

CREATE INDEX IF NOT EXISTS zones_city_id_idx ON public.zones (city_id);
CREATE INDEX IF NOT EXISTS env_data_zone_time_idx ON public.environmental_data (zone_id, observation_time DESC);
CREATE INDEX IF NOT EXISTS scenarios_created_by_idx ON public.simulation_scenarios (created_by);
CREATE INDEX IF NOT EXISTS runs_scenario_id_idx ON public.simulation_runs (scenario_id);
CREATE INDEX IF NOT EXISTS predictions_sim_id_idx ON public.predictions (simulation_id);
CREATE INDEX IF NOT EXISTS predictions_zone_id_idx ON public.predictions (zone_id);
CREATE INDEX IF NOT EXISTS affected_areas_sim_id_idx ON public.affected_areas (simulation_id);
CREATE INDEX IF NOT EXISTS audit_logs_actor_time_idx ON public.audit_logs (actor_id, created_at DESC);

-- ============================================================================
-- Automatic Profile Creation Trigger (defaults safely to role = 'user')
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, full_name, role)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
        'user'
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
