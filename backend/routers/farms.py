from __future__ import annotations

from fastapi import APIRouter, HTTPException

from backend.db import parse_json_field, query_all, query_one
from backend.services.health import get_farm_score, get_latest_zone_scores, score_color
from backend.services.profit import get_latest_profit, recompute_farm_profit
from backend.services.vision import get_zone_detections

router = APIRouter(prefix="/api/farms", tags=["farms"])


@router.get("/{farm_id}/map")
def farm_map(farm_id: str):
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    zones = query_all("SELECT * FROM zones WHERE farm_id = ?", (farm_id,))
    scores = get_latest_zone_scores(farm_id)

    result_zones = []
    for z in zones:
        zs = scores.get(z["id"], {"score": None, "factors": {}})
        score = zs["score"]
        detections = query_all(
            """SELECT class_name, confidence FROM detections
               WHERE zone_id = ? ORDER BY confidence DESC LIMIT 1""",
            (z["id"],),
        )
        top_issue = detections[0]["class_name"] if detections else None
        result_zones.append(
            {
                "zone_id": z["id"],
                "crop_type": z["crop_type"],
                "map_x": z["map_x"],
                "map_y": z["map_y"],
                "map_w": z.get("map_w", 0.2),
                "map_h": z.get("map_h", 0.3),
                "splat_x": z.get("splat_x"),
                "splat_y": z.get("splat_y"),
                "splat_z": z.get("splat_z"),
                "score": score,
                "factors": zs["factors"],
                "color": score_color(score),
                "top_issue": top_issue,
                "flagged": score is not None and score < 65,
            }
        )

    return {
        "farm_id": farm_id,
        "farm_name": farm["name"],
        "farm_score": get_farm_score(farm_id),
        "zones": result_zones,
    }


@router.get("/{farm_id}/treatments")
def farm_treatments(farm_id: str):
    rows = query_all(
        """SELECT d.zone_id, d.class_name, COUNT(*) as count,
                  MAX(d.confidence) as max_conf,
                  t.id as treatment_id, t.pesticide_name, t.organic_alternative,
                  t.application_notes, t.source, t.cost_per_application
           FROM detections d
           JOIN zones z ON d.zone_id = z.id
           LEFT JOIN treatments t ON d.treatment_id = t.id
           WHERE z.farm_id = ?
           GROUP BY d.zone_id, d.class_name
           ORDER BY max_conf DESC""",
        (farm_id,),
    )
    return {
        "rows": [
            {
                "zone_id": r["zone_id"],
                "class_name": r["class_name"],
                "count": r["count"],
                "max_conf": r["max_conf"],
                "urgent": r["max_conf"] >= 0.85,
                "treatment": {
                    "id": r["treatment_id"],
                    "pesticide_name": r["pesticide_name"],
                    "organic_alternative": r["organic_alternative"],
                    "application_notes": r["application_notes"],
                    "source": r["source"],
                    "cost_per_application": r["cost_per_application"],
                }
                if r["treatment_id"]
                else None,
            }
            for r in rows
        ]
    }


@router.get("/{farm_id}/profit")
def farm_profit(farm_id: str):
    profit = get_latest_profit(farm_id)
    econ = query_all("SELECT crop_type, market_price_per_unit, price_source FROM crop_economics")
    return {**profit, "price_sources": {e["crop_type"]: e["price_source"] for e in econ}}


@router.get("/{farm_id}/splat")
def farm_splat(farm_id: str):
    scene = query_one(
        "SELECT * FROM splat_scenes WHERE farm_id = ? ORDER BY captured_at DESC LIMIT 1",
        (farm_id,),
    )
    zones = query_all("SELECT id, splat_x, splat_y, splat_z, map_x, map_y FROM zones WHERE farm_id = ?", (farm_id,))
    scores = get_latest_zone_scores(farm_id)
    markers = []
    for z in zones:
        score = scores.get(z["id"], {}).get("score")
        markers.append(
            {
                "zone_id": z["id"],
                "splat_x": z["splat_x"],
                "splat_y": z["splat_y"],
                "splat_z": z["splat_z"],
                "map_x": z["map_x"],
                "map_y": z["map_y"],
                "color": score_color(score),
                "score": score,
            }
        )
    return {
        "farm_id": farm_id,
        "provider": scene["provider"] if scene else "fallback",
        "embed_url": scene["embed_url"] if scene else None,
        "markers": markers,
    }


@router.get("/{farm_id}/zones/{zone_id}")
def zone_detail(farm_id: str, zone_id: str):
    zone = query_one("SELECT * FROM zones WHERE id = ? AND farm_id = ?", (zone_id, farm_id))
    if not zone:
        raise HTTPException(404, "Zone not found")
    scores = get_latest_zone_scores(farm_id)
    zs = scores.get(zone_id, {})
    detections = get_zone_detections(zone_id)
    from backend.services.profit import get_latest_profit

    profit_data = get_latest_profit(farm_id)
    zone_profit = next((z for z in profit_data["zones"] if z["zone_id"] == zone_id), None)
    return {
        "zone": zone,
        "score": zs.get("score"),
        "factors": zs.get("factors", {}),
        "color": score_color(zs.get("score")),
        "detections": detections,
        "profit": zone_profit,
    }
