"""Geospatial GeoJSON generator & environmental CSV validation service (Phase 3)."""
import csv
import io
from datetime import datetime, timezone
from typing import Any, Dict, List, Tuple

from app.services.demo_data import DEMO_ZONES

# Uploaded environmental records held in memory (also persisted to Supabase when connected)
UPLOADED_ENV_RECORDS: List[Dict[str, Any]] = []

REQUIRED_CSV_COLUMNS = {"zone_code", "rainfall_mm", "duration_hours"}


def build_gis_layers() -> Dict[str, Any]:
    """Return synthetic GeoJSON FeatureCollections centered on MetroTwin Demo City (13.0827, 80.2707)."""
    zone_boxes: Dict[str, Tuple[float, float, float, float]] = {
        "ZONE-A": (80.242, 13.066, 80.264, 13.081),
        "ZONE-B": (80.265, 13.066, 80.287, 13.081),
        "ZONE-C": (80.288, 13.074, 80.308, 13.095),
        "ZONE-D": (80.265, 13.083, 80.287, 13.098),
        "ZONE-E": (80.242, 13.083, 80.264, 13.100),
    }

    zone_features: List[Dict[str, Any]] = []
    for z in DEMO_ZONES:
        min_lng, min_lat, max_lng, max_lat = zone_boxes.get(
            z.zone_code, (80.26, 13.07, 80.28, 13.09)
        )
        zone_features.append(
            {
                "type": "Feature",
                "properties": {
                    "id": z.id,
                    "zone_code": z.zone_code,
                    "zone_name": z.zone_name,
                    "zone_type": z.zone_type,
                    "elevation_m": z.elevation,
                    "slope_deg": z.slope_deg,
                    "drainage_capacity": z.drainage_capacity,
                    "risk_score": z.risk_score,
                    "risk_category": z.risk_category,
                    "population_est": z.population_est,
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [
                        [
                            [min_lng, min_lat],
                            [max_lng, min_lat],
                            [max_lng, max_lat],
                            [min_lng, max_lat],
                            [min_lng, min_lat],
                        ]
                    ],
                },
            }
        )

    road_features: List[Dict[str, Any]] = [
        {
            "type": "Feature",
            "properties": {"name": "Riverfront Express Rd", "status": "Flooded", "elevation_m": 4.5},
            "geometry": {"type": "LineString", "coordinates": [[80.242, 13.067], [80.286, 13.067]]},
        },
        {
            "type": "Feature",
            "properties": {"name": "South Basin Underpass", "status": "Caution", "elevation_m": 5.6},
            "geometry": {"type": "LineString", "coordinates": [[80.264, 13.073], [80.288, 13.073]]},
        },
        {
            "type": "Feature",
            "properties": {"name": "Central Spine Avenue", "status": "Open", "elevation_m": 8.2},
            "geometry": {"type": "LineString", "coordinates": [[80.287, 13.066], [80.287, 13.099]]},
        },
        {
            "type": "Feature",
            "properties": {"name": "Highland Ridge Bypass", "status": "Open", "elevation_m": 16.5},
            "geometry": {"type": "LineString", "coordinates": [[80.242, 13.098], [80.288, 13.098]]},
        },
    ]

    drainage_features: List[Dict[str, Any]] = [
        {
            "type": "Feature",
            "properties": {"name": "West Stormwater Trunk", "capacity_pct": 54},
            "geometry": {
                "type": "LineString",
                "coordinates": [[80.252, 13.092], [80.253, 13.078], [80.252, 13.063]],
            },
        },
        {
            "type": "Feature",
            "properties": {"name": "Central Basin Conduit", "capacity_pct": 68},
            "geometry": {
                "type": "LineString",
                "coordinates": [[80.276, 13.091], [80.275, 13.077], [80.276, 13.063]],
            },
        },
        {
            "type": "Feature",
            "properties": {"name": "East Park Outfall", "capacity_pct": 74},
            "geometry": {
                "type": "LineString",
                "coordinates": [[80.298, 13.088], [80.295, 13.072], [80.289, 13.063]],
            },
        },
    ]

    water_body_features: List[Dict[str, Any]] = [
        {
            "type": "Feature",
            "properties": {"name": "Demo River Channel", "type": "river"},
            "geometry": {
                "type": "Polygon",
                "coordinates": [
                    [
                        [80.238, 13.059],
                        [80.312, 13.059],
                        [80.312, 13.0655],
                        [80.238, 13.0655],
                        [80.238, 13.059],
                    ]
                ],
            },
        }
    ]

    return {
        "center": [80.2707, 13.0827],
        "data_source": "synthetic_demo",
        "layers": {
            "zones": {"type": "FeatureCollection", "features": zone_features},
            "roads": {"type": "FeatureCollection", "features": road_features},
            "drainage": {"type": "FeatureCollection", "features": drainage_features},
            "water_body": {"type": "FeatureCollection", "features": water_body_features},
        },
    }


def validate_and_parse_csv(content_bytes: bytes) -> Dict[str, Any]:
    """Validate uploaded environmental CSV data row by row."""
    text = content_bytes.decode("utf-8-sig", errors="replace")
    reader = csv.DictReader(io.StringIO(text))
    headers = {h.strip() for h in (reader.fieldnames or [])}
    missing = sorted(REQUIRED_CSV_COLUMNS - headers)
    if missing:
        return {
            "ok": False,
            "rows_received": 0,
            "rows_valid": 0,
            "rows_rejected": 0,
            "errors": [f"Missing required column(s): {', '.join(missing)}"],
            "valid_records": [],
        }

    valid_codes = {z.zone_code: z.id for z in DEMO_ZONES}
    valid_records: List[Dict[str, Any]] = []
    errors: List[str] = []
    row_num = 1

    for row in reader:
        row_num += 1
        zone_code = (row.get("zone_code") or "").strip().upper()
        if zone_code not in valid_codes:
            errors.append(f"Row {row_num}: unknown zone_code '{zone_code}' (expected one of {sorted(valid_codes)})")
            continue

        try:
            rainfall = float(row.get("rainfall_mm", ""))
            duration = float(row.get("duration_hours", ""))
            water_level = float(row["water_level_m"]) if row.get("water_level_m") not in (None, "") else None
            humidity = float(row["humidity_pct"]) if row.get("humidity_pct") not in (None, "") else None
            temp = float(row["temperature_c"]) if row.get("temperature_c") not in (None, "") else None
        except ValueError:
            errors.append(f"Row {row_num}: invalid numeric value in environmental columns")
            continue

        if rainfall < 0 or rainfall > 1000:
            errors.append(f"Row {row_num}: rainfall_mm={rainfall} out of valid range [0, 1000]")
            continue
        if duration <= 0 or duration > 168:
            errors.append(f"Row {row_num}: duration_hours={duration} out of valid range (0, 168]")
            continue
        if humidity is not None and not (0 <= humidity <= 100):
            errors.append(f"Row {row_num}: humidity_pct={humidity} out of valid range [0, 100]")
            continue

        record = {
            "zone_id": valid_codes[zone_code],
            "zone_code": zone_code,
            "rainfall_mm": rainfall,
            "duration_hours": duration,
            "water_level_m": water_level,
            "humidity_pct": humidity,
            "temperature_c": temp,
            "observation_time": (row.get("observation_time") or datetime.now(timezone.utc).isoformat()).strip(),
            "source_type": "manual_upload",
        }
        valid_records.append(record)

    return {
        "ok": len(valid_records) > 0,
        "rows_received": row_num - 1,
        "rows_valid": len(valid_records),
        "rows_rejected": len(errors),
        "errors": errors[:20],
        "valid_records": valid_records,
    }
