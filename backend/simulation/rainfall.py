"""Rainfall scenario parameterization module (Phase 5 expansion)."""


def rainfall_intensity_mm_hr(rainfall_mm: float, duration_hours: float) -> float:
    return rainfall_mm / max(duration_hours, 0.25)
