"""Seed Gill Tract Community Farm demo data."""

from __future__ import annotations

import json
import uuid
from datetime import datetime, timezone
from pathlib import Path

from backend.db import execute, init_db, query_one
from backend.services.harvest import ensure_zone_plant_dates, migrate_harvest_columns


def _uid() -> str:
    return str(uuid.uuid4())


def seed_if_empty():
    init_db()
    migrate_harvest_columns()
    existing = query_one("SELECT id FROM farms WHERE id = ?", ("gill-tract-1",))
    if existing:
        ensure_zone_plant_dates("gill-tract-1")
        return

    now = datetime.now(timezone.utc).isoformat()

    execute(
        """INSERT INTO farms (id, name, location, latitude, longitude)
           VALUES (?, ?, ?, ?, ?)""",
        (
            "gill-tract-1",
            "Gill Tract Community Farm",
            "Albany, CA (UC Berkeley)",
            37.8897,
            -122.3012,
        ),
    )

    zones = [
        ("Z1", 0, "tomato", 0.12, 0.15, 0.5, 0.8, 0.21, 0.28, 0.26, 0.34, "2026-04-01"),
        ("Z2", 1, "tomato", 0.14, -0.2, 0.3, 0.6, 0.5, 0.26, 0.24, 0.36, "2026-03-15"),
        ("Z3", 2, "tomato", 0.11, 0.35, 0.2, 0.55, 0.79, 0.3, 0.26, 0.32, "2026-04-10"),
        ("Z4", 3, "lettuce", 0.10, -0.4, 0.1, 0.4, 0.24, 0.68, 0.28, 0.30, "2026-05-15"),
        ("Z5", 4, "pepper", 0.09, 0.0, -0.1, 0.45, 0.52, 0.70, 0.24, 0.28, "2026-04-05"),
        ("Z6", 5, "lettuce", 0.08, 0.4, -0.2, 0.35, 0.82, 0.66, 0.24, 0.32, "2026-05-20"),
    ]
    for z in zones:
        zid, marker, crop, acreage, sx, sy, sz, mx, my, mw, mh, planted = z
        from backend.services.harvest import lookup_crop
        from datetime import date, timedelta

        meta = lookup_crop(crop) or {"days_to_maturity": 75}
        planted_d = date.fromisoformat(planted)
        harvest_d = planted_d + timedelta(days=meta["days_to_maturity"])
        execute(
            """INSERT INTO zones (id, farm_id, marker_id, crop_type, acreage,
               splat_x, splat_y, splat_z, map_x, map_y, map_w, map_h,
               planted_at, expected_harvest_at)
               VALUES (?, 'gill-tract-1', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (zid, marker, crop, acreage, sx, sy, sz, mx, my, mw, mh, planted, harvest_d.isoformat()),
        )

    treatments_path = Path(__file__).parent / "treatments.json"
    treatments = json.loads(treatments_path.read_text())
    for t in treatments:
        execute(
            """INSERT INTO treatments (id, class_name, pesticide_name, organic_alternative,
               application_notes, cost_per_application, source)
               VALUES (?, ?, ?, ?, ?, ?, ?)""",
            (
                t["id"],
                t["class_name"],
                t["pesticide_name"],
                t["organic_alternative"],
                t["application_notes"],
                t["cost_per_application"],
                t["source"],
            ),
        )

    economics = [
        ("eco-tomato", "tomato", 12000, "lb", 0.45, 3200, "USDA NASS"),
        ("eco-lettuce", "lettuce", 8000, "lb", 0.65, 2800, "USDA NASS"),
        ("eco-pepper", "pepper", 10000, "lb", 0.85, 3500, "USDA NASS"),
    ]
    for e in economics:
        execute(
            """INSERT INTO crop_economics (id, crop_type, baseline_yield_per_acre,
               unit, market_price_per_unit, input_cost_per_acre, price_source, updated_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (*e, now),
        )

    execute(
        """INSERT INTO splat_scenes (id, farm_id, provider, embed_url, captured_at)
           VALUES (?, 'gill-tract-1', 'fallback', NULL, ?)""",
        ("splat-gill-tract-1", now),
    )

    # Seed demo detections
    demo_detections = [
        ("Z2", "weed", "bindweed", 0.87, "tx-bindweed"),
        ("Z2", "weed", "bindweed", 0.82, "tx-bindweed"),
        ("Z2", "weed", "bindweed", 0.79, "tx-bindweed"),
        ("Z3", "disease", "early_blight", 0.74, "tx-early-blight"),
        ("Z3", "disease", "early_blight", 0.71, "tx-early-blight"),
        ("Z5", "pest", "aphids", 0.79, "tx-aphids"),
        ("Z5", "pest", "aphids", 0.76, "tx-aphids"),
        ("Z5", "pest", "aphids", 0.72, "tx-aphids"),
        ("Z5", "pest", "aphids", 0.68, "tx-aphids"),
        ("Z5", "pest", "aphids", 0.65, "tx-aphids"),
    ]
    photo_id = _uid()
    execute(
        """INSERT INTO photos (id, farm_id, zone_id, captured_at, image_url, source)
           VALUES (?, 'gill-tract-1', 'Z2', ?, 'seed/demo.jpg', 'printed_reference')""",
        (photo_id, now),
    )
    for zone_id, dtype, cls, conf, tx_id in demo_detections:
        execute(
            """INSERT INTO detections (id, photo_id, zone_id, type, class_name,
               confidence, treatment_id, detected_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (_uid(), photo_id, zone_id, dtype, cls, conf, tx_id, now),
        )

    # Initial health scores
    health_data = [
        ("Z1", 92, {"weeds": 4, "disease": 2, "pests": 0, "humidity": 2}),
        ("Z2", 46, {"weeds": 33, "disease": 8, "pests": 4, "humidity": 9}),
        ("Z3", 71, {"weeds": 12, "disease": 18, "pests": 6, "humidity": 5}),
        ("Z4", 88, {"weeds": 6, "disease": 3, "pests": 1, "humidity": 2}),
        ("Z5", 63, {"weeds": 10, "disease": 5, "pests": 22, "humidity": 8}),
        ("Z6", 90, {"weeds": 3, "disease": 2, "pests": 2, "humidity": 3}),
    ]
    for zone_id, score, factors in health_data:
        execute(
            """INSERT INTO farm_health_scores (id, farm_id, zone_id, computed_at, score, factors)
               VALUES (?, 'gill-tract-1', ?, ?, ?, ?)""",
            (_uid(), zone_id, now, score, json.dumps(factors)),
        )

    execute(
        """INSERT INTO farm_health_scores (id, farm_id, zone_id, computed_at, score, factors)
           VALUES (?, 'gill-tract-1', NULL, ?, 72, ?)""",
        (_uid(), now, json.dumps({"weeds": 11, "disease": 7, "pests": 6, "humidity": 5})),
    )

    execute(
        """INSERT INTO reports (id, farm_id, period, health_score, top_profit_zone,
           lowest_profit_zone, ai_summary, generated_at)
           VALUES (?, 'gill-tract-1', 'Last 24 hours', 72, 'Z1', 'Z2', ?, ?)""",
        (
            _uid(),
            "Most of Gill Tract looks healthy, but Zone 2 needs attention first — bindweed showed up in three scans at high confidence (0.87). Zone 5 has early aphid pressure worth watching. Treating Zone 2 could recover an estimated $1,701 in season profit. Zones 1, 4, and 6 are green across weed, disease, and pest checks.",
            now,
        ),
    )

    from backend.services.profit import recompute_farm_profit

    recompute_farm_profit("gill-tract-1")
