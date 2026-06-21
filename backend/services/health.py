from __future__ import annotations

from backend.db import parse_json_field, query_all, query_one


def score_color(score: float | None) -> str:
    if score is None:
        return "gray"
    if score >= 80:
        return "green"
    if score >= 50:
        return "amber"
    return "red"


def get_latest_zone_scores(farm_id: str) -> dict[str, dict]:
    rows = query_all(
        """SELECT h.zone_id, h.score, h.factors, h.computed_at
           FROM farm_health_scores h
           INNER JOIN (
             SELECT zone_id, MAX(computed_at) AS max_at
             FROM farm_health_scores
             WHERE farm_id = ? AND zone_id IS NOT NULL
             GROUP BY zone_id
           ) latest ON h.zone_id = latest.zone_id AND h.computed_at = latest.max_at
           WHERE h.farm_id = ?""",
        (farm_id, farm_id),
    )
    return {
        r["zone_id"]: {
            "score": r["score"],
            "factors": parse_json_field(r["factors"]) or {},
        }
        for r in rows
    }


def get_farm_score(farm_id: str) -> float | None:
    row = query_one(
        """SELECT score FROM farm_health_scores
           WHERE farm_id = ? AND zone_id IS NULL
           ORDER BY computed_at DESC LIMIT 1""",
        (farm_id,),
    )
    if row:
        return row["score"]
    scores = get_latest_zone_scores(farm_id)
    if not scores:
        return None
    return round(sum(s["score"] for s in scores.values()) / len(scores), 1)


def compute_zone_health(zone_id: str, farm_id: str) -> tuple[float, dict]:
    """Health from peak detection pressure per category (not cumulative spam)."""
    rows = query_all(
        """SELECT type, MAX(confidence) AS peak_conf, COUNT(*) AS n
           FROM detections
           WHERE zone_id = ? AND detected_at >= datetime('now', '-7 days')
           GROUP BY type""",
        (zone_id,),
    )

    peak = {r["type"]: r["peak_conf"] for r in rows}
    counts = {r["type"]: r["n"] for r in rows}

    # Peak confidence drives pressure; count adds a small bump (capped)
    weed_pressure = min(100, (peak.get("weed", 0) or 0) * 55 + min(counts.get("weed", 0), 5) * 3)
    disease_pressure = min(100, (peak.get("disease", 0) or 0) * 60 + min(counts.get("disease", 0), 4) * 2)
    pest_pressure = min(100, (peak.get("pest", 0) or 0) * 50 + min(counts.get("pest", 0), 5) * 2)

    weather = query_one(
        """SELECT humidity_pct FROM weather_readings
           WHERE farm_id = ? ORDER BY recorded_at DESC LIMIT 1""",
        (farm_id,),
    )
    humidity = 0.0
    if weather and weather.get("humidity_pct"):
        h = weather["humidity_pct"]
        humidity = max(0, min(15, abs(h - 65) * 0.4))

    factors = {
        "weeds": round(weed_pressure),
        "disease": round(disease_pressure),
        "pests": round(pest_pressure),
        "humidity": round(humidity),
    }
    penalty = (
        factors["weeds"] * 0.35
        + factors["disease"] * 0.30
        + factors["pests"] * 0.25
        + factors["humidity"] * 0.10
    )
    score = max(0, min(100, round(100 - penalty)))
    return score, factors


def recompute_all_health(farm_id: str) -> float:
    import json
    import uuid
    from datetime import datetime, timezone

    from backend.db import execute

    now = datetime.now(timezone.utc).isoformat()
    zones = query_all("SELECT id FROM zones WHERE farm_id = ?", (farm_id,))
    scores = []
    for z in zones:
        score, factors = compute_zone_health(z["id"], farm_id)
        scores.append(score)
        execute(
            """INSERT INTO farm_health_scores (id, farm_id, zone_id, computed_at, score, factors)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (str(uuid.uuid4()), farm_id, z["id"], now, score, json.dumps(factors)),
        )

    farm_score = round(sum(scores) / len(scores), 1) if scores else 0
    avg_factors = {"weeds": 0, "disease": 0, "pests": 0, "humidity": 0}
    if zones:
        for zs in get_latest_zone_scores(farm_id).values():
            for k in avg_factors:
                avg_factors[k] += zs["factors"].get(k, 0)
        n = len(get_latest_zone_scores(farm_id))
        avg_factors = {k: round(v / n) for k, v in avg_factors.items()}

    execute(
        """INSERT INTO farm_health_scores (id, farm_id, zone_id, computed_at, score, factors)
           VALUES (?, ?, NULL, ?, ?, ?)""",
        (str(uuid.uuid4()), farm_id, now, farm_score, json.dumps(avg_factors)),
    )
    return farm_score
