"""Idempotent repairs for Gill Tract demo — zone layout, economics, detection dedup."""

from __future__ import annotations

from backend.db import execute, query_one

# Normalized map layout (center x/y, width, height) — matches marketing dashboard
ZONE_LAYOUT = {
    "Z1": (0.21, 0.29, 0.26, 0.34),
    "Z2": (0.50, 0.28, 0.24, 0.36),
    "Z3": (0.79, 0.30, 0.26, 0.32),
    "Z4": (0.24, 0.67, 0.28, 0.30),
    "Z5": (0.54, 0.68, 0.24, 0.28),
    "Z6": (0.82, 0.66, 0.24, 0.32),
}

# Community-farm scale yields (lb/ac) — not industrial 50k/ac on micro-plots
COMMUNITY_ECONOMICS = {
    "tomato": (12000, "lb", 0.45, 3200),
    "lettuce": (8000, "lb", 0.65, 2800),
    "pepper": (10000, "lb", 0.85, 3500),
}

PLANT_DATES = {
    "Z1": "2026-04-01",
    "Z2": "2026-03-15",
    "Z3": "2026-04-10",
    "Z4": "2026-05-15",
    "Z5": "2026-04-05",
    "Z6": "2026-05-20",
}


def repair_gill_tract(farm_id: str = "gill-tract-1"):
    if not query_one("SELECT id FROM farms WHERE id = ?", (farm_id,)):
        return

    for zone_id, (mx, my, mw, mh) in ZONE_LAYOUT.items():
        execute(
            """UPDATE zones SET map_x = ?, map_y = ?, map_w = ?, map_h = ?
               WHERE id = ? AND farm_id = ?""",
            (mx, my, mw, mh, zone_id, farm_id),
        )
        if zone_id in PLANT_DATES:
            execute(
                "UPDATE zones SET planted_at = ? WHERE id = ? AND farm_id = ?",
                (PLANT_DATES[zone_id], zone_id, farm_id),
            )

    for crop, (yield_ac, unit, price, input_cost) in COMMUNITY_ECONOMICS.items():
        execute(
            """UPDATE crop_economics SET baseline_yield_per_acre = ?, unit = ?,
               market_price_per_unit = ?, input_cost_per_acre = ?
               WHERE crop_type = ?""",
            (yield_ac, unit, price, input_cost, crop),
        )

    # Dedupe runaway detections from repeated uploads — keep 3 strongest per zone+type
    from backend.db import query_all

    for zone_id in ZONE_LAYOUT:
        for dtype in ("weed", "disease", "pest"):
            dupes = query_all(
                """SELECT id FROM detections
                   WHERE zone_id = ? AND type = ?
                   ORDER BY confidence DESC, detected_at DESC""",
                (zone_id, dtype),
            )
            for row in dupes[3:]:
                execute("DELETE FROM detections WHERE id = ?", (row["id"],))

    from backend.services.health import recompute_all_health
    from backend.services.profit import recompute_farm_profit
    from backend.services.harvest import ensure_zone_plant_dates

    ensure_zone_plant_dates(farm_id)
    recompute_all_health(farm_id)
    recompute_farm_profit(farm_id)
