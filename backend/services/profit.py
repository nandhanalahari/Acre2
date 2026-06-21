from __future__ import annotations

import uuid
from datetime import datetime, timezone

from backend.db import execute, query_all, query_one
from backend.services.health import get_latest_zone_scores


def get_economics(crop_type: str) -> dict | None:
    return query_one(
        """SELECT * FROM crop_economics WHERE crop_type = ?
           ORDER BY updated_at DESC LIMIT 1""",
        (crop_type,),
    )


def treatment_cost_for_zone(zone_id: str) -> float:
    rows = query_all(
        """SELECT DISTINCT t.cost_per_application
           FROM detections d
           JOIN treatments t ON d.treatment_id = t.id
           WHERE d.zone_id = ? AND d.detected_at >= datetime('now', '-7 days')""",
        (zone_id,),
    )
    return min(150.0, sum(r["cost_per_application"] or 0 for r in rows))


def compute_zone_profit(zone: dict, health_score: float, economics: dict) -> dict:
    yield_factor = max(0.35, min(1.0, health_score / 100.0))
    acreage = zone.get("acreage") or 0.1
    baseline = economics["baseline_yield_per_acre"]
    price = economics["market_price_per_unit"]
    input_cost = economics["input_cost_per_acre"]
    treatment_costs = treatment_cost_for_zone(zone["id"])

    expected_yield = baseline * acreage * yield_factor
    revenue = expected_yield * price
    costs = input_cost * acreage + treatment_costs
    profit = revenue - costs

    return {
        "expected_yield": round(expected_yield, 1),
        "revenue": round(revenue, 2),
        "costs": round(costs, 2),
        "profit": round(profit, 2),
        "treatment_costs": round(treatment_costs, 2),
    }


def compute_zone_profit_at_score(zone: dict, score: float, economics: dict) -> float:
    return compute_zone_profit(zone, score, economics)["profit"]


def _worst_health_zone(farm_id: str, zones: list[dict], zone_scores: dict) -> dict | None:
    if not zones:
        return None
    return min(
        zones,
        key=lambda z: zone_scores.get(z["id"], {}).get("score", 100),
    )


def recompute_farm_profit(farm_id: str) -> dict:
    now = datetime.now(timezone.utc).isoformat()
    zones = query_all("SELECT * FROM zones WHERE farm_id = ?", (farm_id,))
    zone_scores = get_latest_zone_scores(farm_id)
    results = []

    for zone in zones:
        zs = zone_scores.get(zone["id"], {"score": 75})
        econ = get_economics(zone["crop_type"] or "tomato")
        if not econ:
            continue
        p = compute_zone_profit(zone, zs["score"], econ)
        results.append({"zone_id": zone["id"], "crop_type": zone["crop_type"], **p})

    results.sort(key=lambda x: x["profit"], reverse=True)
    for rank, r in enumerate(results, 1):
        execute(
            """INSERT INTO zone_profit (id, zone_id, computed_at, expected_yield,
               revenue, costs, profit, rank_in_farm)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (
                str(uuid.uuid4()),
                r["zone_id"],
                now,
                r["expected_yield"],
                r["revenue"],
                r["costs"],
                r["profit"],
                rank,
            ),
        )

    top = results[0] if results else None
    bottom = results[-1] if results else None
    worst_zone = _worst_health_zone(farm_id, zones, zone_scores)
    estimated_gain = 0.0

    if worst_zone:
        econ = get_economics(worst_zone["crop_type"] or "tomato")
        if econ:
            current_score = zone_scores.get(worst_zone["id"], {}).get("score", 75)
            current = compute_zone_profit(worst_zone, current_score, econ)["profit"]
            treated = compute_zone_profit_at_score(worst_zone, 95.0, econ)
            estimated_gain = max(0, round(treated - current, 2))

    return {
        "zones": results,
        "top_zone": top,
        "bottom_zone": bottom,
        "estimated_gain_if_treated": estimated_gain,
        "worst_zone_id": worst_zone["id"] if worst_zone else None,
    }


def get_latest_profit(farm_id: str) -> dict:
    zones = query_all("SELECT id FROM zones WHERE farm_id = ?", (farm_id,))
    zone_ids = [z["id"] for z in zones]
    if not zone_ids:
        return {"zones": [], "estimated_gain_if_treated": 0}

    placeholders = ",".join("?" * len(zone_ids))
    rows = query_all(
        f"""SELECT zp.*, z.crop_type FROM zone_profit zp
            JOIN zones z ON zp.zone_id = z.id
            WHERE zp.zone_id IN ({placeholders})
            AND zp.computed_at = (
              SELECT MAX(computed_at) FROM zone_profit WHERE zone_id = zp.zone_id
            )
            ORDER BY zp.rank_in_farm ASC""",
        tuple(zone_ids),
    )

    if not rows:
        return recompute_farm_profit(farm_id)

    top = rows[0]
    bottom = rows[-1]
    all_zones = query_all("SELECT * FROM zones WHERE farm_id = ?", (farm_id,))
    zone_scores = get_latest_zone_scores(farm_id)
    worst_zone = _worst_health_zone(farm_id, all_zones, zone_scores)
    estimated_gain = 0.0
    if worst_zone:
        econ = get_economics(worst_zone["crop_type"] or "tomato")
        if econ:
            current_score = zone_scores.get(worst_zone["id"], {}).get("score", 75)
            current = compute_zone_profit(worst_zone, current_score, econ)["profit"]
            treated = compute_zone_profit_at_score(worst_zone, 95.0, econ)
            estimated_gain = max(0, round(treated - current, 2))

    return {
        "zones": [
            {
                "zone_id": r["zone_id"],
                "crop_type": r["crop_type"],
                "expected_yield": r["expected_yield"],
                "revenue": r["revenue"],
                "costs": r["costs"],
                "profit": r["profit"],
                "rank_in_farm": r["rank_in_farm"],
            }
            for r in rows
        ],
        "top_zone": {
            "zone_id": top["zone_id"],
            "profit": top["profit"],
            "crop_type": top["crop_type"],
        },
        "bottom_zone": {
            "zone_id": bottom["zone_id"],
            "profit": bottom["profit"],
            "crop_type": bottom["crop_type"],
        },
        "estimated_gain_if_treated": estimated_gain,
        "worst_zone_id": worst_zone["id"] if worst_zone else None,
    }
