from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException

from backend.db import execute, query_all, query_one
from backend.services.health import recompute_all_health
from backend.services.profit import get_latest_profit, recompute_farm_profit
from backend.services.summary import generate_summary
from backend.services.redis_store import store_report_memory

router = APIRouter(prefix="/api/farms", tags=["reports"])


@router.get("/{farm_id}/report/latest")
def latest_report(farm_id: str):
    row = query_one(
        """SELECT * FROM reports WHERE farm_id = ?
           ORDER BY generated_at DESC LIMIT 1""",
        (farm_id,),
    )
    if not row:
        return {"report": None}
    return {
        "report": {
            "period": row["period"],
            "health_score": row["health_score"],
            "ai_summary": row["ai_summary"],
            "generated_at": row["generated_at"],
            "top_profit_zone": row.get("top_profit_zone"),
            "lowest_profit_zone": row.get("lowest_profit_zone"),
            "priority_zones": [row.get("lowest_profit_zone")] if row.get("lowest_profit_zone") else [],
        }
    }


@router.post("/{farm_id}/report")
def generate_report(farm_id: str):
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    health_score = recompute_all_health(farm_id)
    profit = recompute_farm_profit(farm_id)

    treatments = query_all(
        """SELECT d.class_name, d.zone_id, MAX(d.confidence) as conf
           FROM detections d JOIN zones z ON d.zone_id = z.id
           WHERE z.farm_id = ? GROUP BY d.class_name, d.zone_id
           ORDER BY conf DESC LIMIT 5""",
        (farm_id,),
    )
    priority_issues = [
        f"{t['class_name']} in {t['zone_id']} ({t['conf']:.2f})" for t in treatments
    ]

    period_data = {
        "farm_name": farm["name"],
        "health_score": health_score,
        "top_zone_id": profit.get("top_zone", {}).get("zone_id"),
        "bottom_zone_id": profit.get("bottom_zone", {}).get("zone_id"),
        "worst_zone_id": profit.get("worst_zone_id"),
        "estimated_gain_if_treated": profit.get("estimated_gain_if_treated"),
        "top_profit": profit.get("top_zone", {}).get("profit"),
        "bottom_profit": profit.get("bottom_zone", {}).get("profit"),
        "priority_issues": priority_issues,
        "zones": profit.get("zones", []),
    }

    ai_summary = generate_summary(period_data)
    now = datetime.now(timezone.utc).isoformat()
    report_id = str(uuid.uuid4())

    execute(
        """INSERT INTO reports (id, farm_id, period, health_score, top_profit_zone,
           lowest_profit_zone, ai_summary, generated_at)
           VALUES (?, ?, 'Last 24 hours', ?, ?, ?, ?, ?)""",
        (
            report_id,
            farm_id,
            health_score,
            profit.get("top_zone", {}).get("zone_id"),
            profit.get("bottom_zone", {}).get("zone_id"),
            ai_summary,
            now,
        ),
    )

    store_report_memory(farm_id, ai_summary)

    return {
        "report": {
            "id": report_id,
            "period": "Last 24 hours",
            "health_score": health_score,
            "ai_summary": ai_summary,
            "generated_at": now,
            "top_profit_zone": profit.get("top_zone", {}).get("zone_id"),
            "lowest_profit_zone": profit.get("bottom_zone", {}).get("zone_id"),
            "priority_zones": [profit.get("worst_zone_id")] if profit.get("worst_zone_id") else [],
            "estimated_gain_if_treated": profit.get("estimated_gain_if_treated"),
        }
    }
