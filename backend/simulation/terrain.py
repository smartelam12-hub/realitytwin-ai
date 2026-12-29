"""Terrain and DEM analysis helper (Phase 3/5 expansion)."""


def elevation_vulnerability_index(elevation_m: float, slope_deg: float) -> float:
    elev_term = max(0.0, (25.0 - elevation_m) / 25.0)
    slope_term = max(0.0, (8.0 - slope_deg) / 8.0)
    return round(min(1.0, 0.7 * elev_term + 0.3 * slope_term), 3)
