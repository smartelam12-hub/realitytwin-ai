"""Simplified terrain-based flood approximation placeholder (Phase 5 expansion).

NOTE: A production/validated water depth estimate requires calibrated
hydrological/hydraulic modeling rather than a simple heuristic.
"""


def approximate_water_depth_m(runoff_mm: float, drainage_capacity_pct: float, elevation_m: float) -> float:
    excess_mm = max(0.0, runoff_mm * (1.0 - drainage_capacity_pct / 130.0))
    terrain_factor = max(0.2, (20.0 - elevation_m) / 20.0)
    return round(min(2.5, (excess_mm / 100.0) * terrain_factor), 2)
