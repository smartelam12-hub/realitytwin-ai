-- ============================================================================
-- RealityTwin AI: Row Level Security (RLS) Policies
-- Security notes:
--   - RLS is enabled on EVERY table in the public schema.
--   - Uses explicit TO authenticated / TO anon roles (never deprecated auth.role()).
--   - Never trusts user_metadata for admin checks.
--   - UPDATE policies include both USING and WITH CHECK.
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.environmental_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.terrain_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.infrastructure ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.simulation_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.affected_areas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.route_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Helper: check if current user is admin via profiles table (service_role manages role upgrades)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = (SELECT auth.uid())
          AND p.role = 'admin'
    );
$$;

-- Profiles: users read/update only their own profile (role cannot be self-elevated)
CREATE POLICY "profiles_select_own"
    ON public.profiles FOR SELECT
    TO authenticated
    USING ((SELECT auth.uid()) = id);

CREATE POLICY "profiles_update_own_safe"
    ON public.profiles FOR UPDATE
    TO authenticated
    USING ((SELECT auth.uid()) = id)
    WITH CHECK (
        (SELECT auth.uid()) = id
        AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid()))
    );

-- Reference geographic tables: readable by anon/authenticated for demo exploration
CREATE POLICY "cities_select_public"
    ON public.cities FOR SELECT
    TO anon, authenticated
    USING (is_demo = TRUE OR (SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "cities_admin_write"
    ON public.cities FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "zones_select_public"
    ON public.zones FOR SELECT
    TO anon, authenticated
    USING (EXISTS (
        SELECT 1 FROM public.cities c
        WHERE c.id = zones.city_id
          AND (c.is_demo = TRUE OR (SELECT auth.uid()) IS NOT NULL)
    ));

CREATE POLICY "zones_admin_write"
    ON public.zones FOR ALL
    TO authenticated
    USING ((SELECT public.is_admin()))
    WITH CHECK ((SELECT public.is_admin()));

CREATE POLICY "terrain_select_public"
    ON public.terrain_data FOR SELECT
    TO anon, authenticated
    USING (TRUE);

CREATE POLICY "infrastructure_select_public"
    ON public.infrastructure FOR SELECT
    TO anon, authenticated
    USING (TRUE);

-- Environmental data: public read for synthetic_demo; authenticated upload own records
CREATE POLICY "env_data_select"
    ON public.environmental_data FOR SELECT
    TO anon, authenticated
    USING (source_type = 'synthetic_demo' OR (SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "env_data_insert_auth"
    ON public.environmental_data FOR INSERT
    TO authenticated
    WITH CHECK (uploaded_by = (SELECT auth.uid()));

-- Simulation scenarios: users see their own + public demo scenarios
CREATE POLICY "scenarios_select_own_or_demo"
    ON public.simulation_scenarios FOR SELECT
    TO authenticated
    USING (created_by = (SELECT auth.uid()) OR is_public_demo = TRUE OR (SELECT public.is_admin()));

CREATE POLICY "scenarios_select_demo_anon"
    ON public.simulation_scenarios FOR SELECT
    TO anon
    USING (is_public_demo = TRUE);

CREATE POLICY "scenarios_insert_own"
    ON public.simulation_scenarios FOR INSERT
    TO authenticated
    WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY "scenarios_update_own"
    ON public.simulation_scenarios FOR UPDATE
    TO authenticated
    USING (created_by = (SELECT auth.uid()))
    WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY "scenarios_delete_own"
    ON public.simulation_scenarios FOR DELETE
    TO authenticated
    USING (created_by = (SELECT auth.uid()));

-- Simulation runs: scoped to scenario ownership or public demo
CREATE POLICY "runs_select_accessible"
    ON public.simulation_runs FOR SELECT
    TO authenticated
    USING (
        run_by = (SELECT auth.uid())
        OR EXISTS (
            SELECT 1 FROM public.simulation_scenarios s
            WHERE s.id = simulation_runs.scenario_id
              AND (s.created_by = (SELECT auth.uid()) OR s.is_public_demo = TRUE)
        )
        OR (SELECT public.is_admin())
    );

CREATE POLICY "runs_insert_own"
    ON public.simulation_runs FOR INSERT
    TO authenticated
    WITH CHECK (run_by = (SELECT auth.uid()));

-- Predictions & Affected Areas: readable when parent run is accessible
CREATE POLICY "predictions_select_accessible"
    ON public.predictions FOR SELECT
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.simulation_runs r
        JOIN public.simulation_scenarios s ON s.id = r.scenario_id
        WHERE r.id = predictions.simulation_id
          AND (r.run_by = (SELECT auth.uid()) OR s.created_by = (SELECT auth.uid()) OR s.is_public_demo = TRUE)
    ));

CREATE POLICY "affected_areas_select_accessible"
    ON public.affected_areas FOR SELECT
    TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.simulation_runs r
        JOIN public.simulation_scenarios s ON s.id = r.scenario_id
        WHERE r.id = affected_areas.simulation_id
          AND (r.run_by = (SELECT auth.uid()) OR s.created_by = (SELECT auth.uid()) OR s.is_public_demo = TRUE)
    ));

-- Route results & Reports: owner only (admins can view all)
CREATE POLICY "routes_select_own"
    ON public.route_results FOR SELECT
    TO authenticated
    USING (created_by = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "routes_insert_own"
    ON public.route_results FOR INSERT
    TO authenticated
    WITH CHECK (created_by = (SELECT auth.uid()));

CREATE POLICY "reports_select_own"
    ON public.reports FOR SELECT
    TO authenticated
    USING (generated_by = (SELECT auth.uid()) OR (SELECT public.is_admin()));

CREATE POLICY "reports_insert_own"
    ON public.reports FOR INSERT
    TO authenticated
    WITH CHECK (generated_by = (SELECT auth.uid()));

-- Audit logs: admins only for reading; backend service_role inserts logs
CREATE POLICY "audit_logs_admin_select"
    ON public.audit_logs FOR SELECT
    TO authenticated
    USING ((SELECT public.is_admin()));
