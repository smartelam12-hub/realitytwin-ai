-- ============================================================================
-- RealityTwin AI: Synthetic Demo City Seed Data
-- Clearly labeled as synthetic_demo data for development & M.Sc. prototype testing
-- ============================================================================

INSERT INTO public.cities (id, city_name, state_name, country, description, center_lat, center_lng, is_demo)
VALUES (
    '11111111-1111-1111-1111-111111111101',
    'MetroTwin Demo City',
    'Tamil Nadu',
    'India',
    'Synthetic coastal-urban digital twin modeled for flood risk & infrastructure simulation research.',
    13.0827,
    80.2707,
    TRUE
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.zones (id, city_id, zone_code, zone_name, zone_type, elevation, slope_deg, drainage_capacity, distance_to_water_m, land_cover, population_est)
VALUES
    ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111101', 'ZONE-A', 'Zone A - Riverfront Core', 'commercial', 4.2, 1.1, 42.0, 140.0, 'impervious_urban', 48500),
    ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111101', 'ZONE-B', 'Zone B - South Basin', 'residential', 5.8, 1.8, 51.0, 380.0, 'dense_residential', 62300),
    ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111101', 'ZONE-C', 'Zone C - Central Transit Hub', 'mixed', 8.5, 2.4, 68.0, 820.0, 'mixed_urban', 39100),
    ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111101', 'ZONE-D', 'Zone D - East Tech Park', 'industrial', 11.4, 3.2, 74.0, 1250.0, 'urban_commercial', 27400),
    ('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111101', 'ZONE-E', 'Zone E - North Highlands', 'greenbelt', 18.6, 5.4, 88.0, 2100.0, 'vegetation_park', 14200)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.environmental_data (zone_id, rainfall_mm, duration_hours, water_level_m, humidity_pct, temperature_c, observation_time, source_type)
VALUES
    ('22222222-2222-2222-2222-222222222201', 118.5, 3.0, 2.45, 92.0, 26.4, NOW() - INTERVAL '1 hour', 'synthetic_demo'),
    ('22222222-2222-2222-2222-222222222202', 96.2, 3.0, 1.82, 89.0, 26.8, NOW() - INTERVAL '1 hour', 'synthetic_demo'),
    ('22222222-2222-2222-2222-222222222203', 74.0, 2.5, 1.12, 84.0, 27.1, NOW() - INTERVAL '1 hour', 'synthetic_demo'),
    ('22222222-2222-2222-2222-222222222204', 58.4, 2.0, 0.78, 81.0, 27.5, NOW() - INTERVAL '1 hour', 'synthetic_demo'),
    ('22222222-2222-2222-2222-222222222205', 42.0, 2.0, 0.45, 78.0, 26.9, NOW() - INTERVAL '1 hour', 'synthetic_demo');

INSERT INTO public.simulation_scenarios (id, city_id, scenario_name, scenario_type, description, rainfall_mm, duration_hours, simulation_status, is_public_demo)
VALUES
    ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111101', 'Heavy Monsoon Surge (120 mm / 3 hr)', 'heavy_rainfall', 'Baseline synthetic stress test for Zone A and Zone B drainage capacity.', 120.0, 3.0, 'completed', TRUE),
    ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111101', 'Moderate Urban Shower (65 mm / 2 hr)', 'moderate_rainfall', 'Moderate rainfall comparison scenario.', 65.0, 2.0, 'completed', TRUE),
    ('33333333-3333-3333-3333-333333333303', '11111111-1111-1111-1111-111111111101', 'Extreme Cloudburst (185 mm / 4 hr)', 'extreme_rainfall', 'Worst-case synthetic scenario for emergency route planning.', 185.0, 4.0, 'draft', TRUE)
ON CONFLICT (id) DO NOTHING;
