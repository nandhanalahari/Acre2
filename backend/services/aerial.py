from __future__ import annotations

import json
import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path

from backend.db import execute, query_all, query_one
from backend.services.gemini import analyze_aerial_photo
from backend.services.health import recompute_all_health

logger = logging.getLogger(__name__)

GRID_COLS = 24
GRID_ROWS = 16


def _empty_grid() -> list[list[float]]:
    return [[0.0 for _ in range(GRID_COLS)] for _ in range(GRID_ROWS)]


def _stamp_grid(grid: list[list[float]], x: float, y: float, intensity: float, radius: float = 0.08):
    """Add a Gaussian blob to normalized heatmap grid."""
    for row in range(GRID_ROWS):
        for col in range(GRID_COLS):
            gx = (col + 0.5) / GRID_COLS
            gy = (row + 0.5) / GRID_ROWS
            d2 = (gx - x) ** 2 + (gy - y) ** 2
            grid[row][col] = min(1.0, grid[row][col] + intensity * max(0, 1 - d2 / (radius * radius)))


def _build_heatmaps(markers: list[dict], zone_factors: list[dict], humidity_base: float) -> dict:
    layers = {
        "weeds": _empty_grid(),
        "disease": _empty_grid(),
        "pests": _empty_grid(),
        "humidity": _empty_grid(),
    }
    type_key = {"weed": "weeds", "disease": "disease", "pest": "pests"}

    for m in markers:
        key = type_key.get(m.get("type", ""), "weeds")
        count = m.get("count", 1)
        conf = m.get("confidence", 0.7)
        intensity = min(1.0, 0.35 + count * 0.05 + conf * 0.2)
        _stamp_grid(layers[key], m["map_x"], m["map_y"], intensity)

    for zf in zone_factors:
        cx, cy = zf.get("map_x", 0.5), zf.get("map_y", 0.5)
        w, h = zf.get("map_w", 0.2), zf.get("map_h", 0.25)
        for key, field in [("weeds", "weed_pressure"), ("disease", "disease_pressure"), ("pests", "pest_pressure")]:
            val = (zf.get(field) or 0) / 100.0
            if val > 0.05:
                _stamp_grid(layers[key], cx, cy, val * 0.85, radius=max(w, h) * 0.45)

    hum = humidity_base / 100.0
    for row in range(GRID_ROWS):
        for col in range(GRID_COLS):
            layers["humidity"][row][col] = min(1.0, hum + (row / GRID_ROWS) * 0.08)

    return {"cols": GRID_COLS, "rows": GRID_ROWS, "layers": layers}


def _humidity_from_weather(farm_id: str) -> float:
    row = query_one(
        "SELECT humidity_pct FROM weather_readings WHERE farm_id = ? ORDER BY recorded_at DESC LIMIT 1",
        (farm_id,),
    )
    if row and row.get("humidity_pct"):
        return float(row["humidity_pct"])
    return 65.0


def _stub_aerial_analysis(farm_id: str) -> dict:
    """Demo markers when Gemini unavailable — spread across Gill Tract zones."""
    zones = query_all("SELECT id, map_x, map_y, map_w, map_h, crop_type FROM zones WHERE farm_id = ?", (farm_id,))
    markers = []
    zone_factors = []
    defaults = {
        "Z1": (5, 10, 5),
        "Z2": (72, 15, 12),
        "Z3": (8, 45, 8),
        "Z4": (3, 5, 3),
        "Z5": (6, 8, 55),
        "Z6": (2, 4, 2),
    }
    for z in zones:
        w, d, p = defaults.get(z["id"], (10, 10, 10))
        zone_factors.append(
            {
                "zone_id": z["id"],
                "map_x": z["map_x"],
                "map_y": z["map_y"],
                "map_w": z.get("map_w", 0.2),
                "map_h": z.get("map_h", 0.3),
                "crop_type": z.get("crop_type"),
                "weed_pressure": w,
                "disease_pressure": d,
                "pest_pressure": p,
            }
        )
        if w > 40:
            markers.append(
                {
                    "type": "weed",
                    "class_name": "bindweed",
                    "map_x": z["map_x"],
                    "map_y": z["map_y"],
                    "count": 7,
                    "confidence": 0.87,
                    "label": "WEED x7",
                }
            )
        if p > 40:
            markers.append(
                {
                    "type": "pest",
                    "class_name": "aphids",
                    "map_x": z["map_x"] + 0.02,
                    "map_y": z["map_y"] + 0.02,
                    "count": 2,
                    "confidence": 0.79,
                    "label": "PEST x2",
                }
            )
    return {"markers": markers, "zone_factors": zone_factors, "model": "acre-stub-aerial"}


def process_aerial(farm_id: str, image_path: Path, image_url: str) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    execute("UPDATE farms SET aerial_image_url = ? WHERE id = ?", (image_url, farm_id))

    crops = query_one("SELECT primary_crops, total_acres FROM farms WHERE id = ?", (farm_id,))
    crop_hint = crops.get("primary_crops") if crops else "tomato, lettuce, pepper"
    acres = crops.get("total_acres") if crops else 2.0

    gemini = analyze_aerial_photo(image_path, crop_hint=crop_hint or "", acres=acres or 2.0)
    if gemini:
        markers = gemini.get("markers", [])
        zone_factors = gemini.get("zone_factors", [])
        model = "gemini-vision-aerial"
    else:
        data = _stub_aerial_analysis(farm_id)
        markers = data["markers"]
        zone_factors = data["zone_factors"]
        model = data["model"]

    humidity = _humidity_from_weather(farm_id)
    hum_penalty = max(0, min(15, abs(humidity - 65) * 0.4))
    for zf in zone_factors:
        zf["humidity_pressure"] = round(hum_penalty)

    heatmap = _build_heatmaps(markers, zone_factors, humidity)
    analysis_id = str(uuid.uuid4())

    execute(
        """INSERT INTO aerial_analyses (id, farm_id, image_url, analyzed_at, markers, heatmap, zone_factors, model)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
        (
            analysis_id,
            farm_id,
            image_url,
            now,
            json.dumps(markers),
            json.dumps(heatmap),
            json.dumps(zone_factors),
            model,
        ),
    )

    _apply_zone_factors(farm_id, zone_factors, humidity)
    _persist_markers_as_detections(farm_id, analysis_id, markers)
    recompute_all_health(farm_id)

    from backend.services.profit import recompute_farm_profit

    recompute_farm_profit(farm_id)

    return get_aerial_view(farm_id)


def _apply_zone_factors(farm_id: str, zone_factors: list[dict], humidity: float):
    import uuid as _uuid

    hum_factor = max(0, min(15, abs(humidity - 65) * 0.4))
    now = datetime.now(timezone.utc).isoformat()

    for zf in zone_factors:
        zone_id = zf.get("zone_id")
        if not zone_id:
            continue
        factors = {
            "weeds": round(min(100, zf.get("weed_pressure", 0))),
            "disease": round(min(100, zf.get("disease_pressure", 0))),
            "pests": round(min(100, zf.get("pest_pressure", 0))),
            "humidity": round(zf.get("humidity_pressure", hum_factor)),
        }
        penalty = (
            factors["weeds"] * 0.35
            + factors["disease"] * 0.30
            + factors["pests"] * 0.25
            + factors["humidity"] * 0.10
        )
        score = max(0, min(100, round(100 - penalty)))
        execute(
            """INSERT INTO farm_health_scores (id, farm_id, zone_id, computed_at, score, factors)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (str(_uuid.uuid4()), farm_id, zone_id, now, score, json.dumps(factors)),
        )


def _persist_markers_as_detections(farm_id: str, analysis_id: str, markers: list[dict]):
    photo_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc).isoformat()
    execute(
        """INSERT INTO photos (id, farm_id, zone_id, captured_at, uploaded_at, image_url, source)
           VALUES (?, ?, NULL, ?, ?, '', 'aerial')""",
        (photo_id, farm_id, now, now),
    )
    execute(
        """DELETE FROM detections WHERE photo_id IN (
             SELECT id FROM photos WHERE farm_id = ? AND source = 'aerial'
           )""",
        (farm_id,),
    )
    execute("DELETE FROM photos WHERE farm_id = ? AND source = 'aerial'", (farm_id,))

    zones = query_all("SELECT id, map_x, map_y FROM zones WHERE farm_id = ?", (farm_id,))

    def nearest_zone(x: float, y: float) -> str:
        best, best_d = zones[0]["id"], 999.0
        for z in zones:
            d = (z["map_x"] - x) ** 2 + (z["map_y"] - y) ** 2
            if d < best_d:
                best_d, best = d, z["id"]
        return best

    for m in markers:
        zid = nearest_zone(m["map_x"], m["map_y"])
        bbox = json.dumps({"x": m["map_x"], "y": m["map_y"], "count": m.get("count", 1)})
        execute(
            """INSERT INTO detections (id, photo_id, zone_id, type, class_name, confidence, bbox, detected_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                str(uuid.uuid4()),
                photo_id,
                zid,
                m.get("type", "weed"),
                m.get("class_name", "unknown"),
                m.get("confidence", 0.75),
                bbox,
                now,
            ),
        )


def get_aerial_view(farm_id: str) -> dict:
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        return {"error": "Farm not found"}

    row = query_one(
        """SELECT * FROM aerial_analyses WHERE farm_id = ?
           ORDER BY analyzed_at DESC LIMIT 1""",
        (farm_id,),
    )

    markers = json.loads(row["markers"]) if row and row.get("markers") else []
    heatmap = json.loads(row["heatmap"]) if row and row.get("heatmap") else None
    zone_factors = json.loads(row["zone_factors"]) if row and row.get("zone_factors") else []

    return {
        "farm_id": farm_id,
        "aerial_image_url": farm.get("aerial_image_url"),
        "analyzed_at": row["analyzed_at"] if row else None,
        "model": row["model"] if row else None,
        "markers": markers,
        "heatmap": heatmap,
        "zone_factors": zone_factors,
        "has_aerial": bool(farm.get("aerial_image_url")),
    }
