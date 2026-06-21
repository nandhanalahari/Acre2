from __future__ import annotations

import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path

from backend.db import execute, query_all, query_one
from backend.services.health import get_latest_zone_scores
from backend.services.profit import get_latest_profit

_CATALOG_PATH = Path(__file__).parent.parent / "data" / "crop_catalog.json"
_catalog: dict | None = None

# Default plant offsets (days ago) per crop for demo farms without planted_at
_DEFAULT_PLANT_OFFSET = {
    "tomato": 45,
    "lettuce": 20,
    "pepper": 40,
    "bell_pepper": 40,
}


def migrate_harvest_columns():
    cols = {r["name"] for r in query_all("PRAGMA table_info(zones)")}
    if "planted_at" not in cols:
        execute("ALTER TABLE zones ADD COLUMN planted_at TEXT")
    if "expected_harvest_at" not in cols:
        execute("ALTER TABLE zones ADD COLUMN expected_harvest_at TEXT")


def ensure_zone_plant_dates(farm_id: str):
    """Backfill planted_at only when missing — never overwrite seeded dates."""
    migrate_harvest_columns()
    zones = query_all(
        "SELECT id, crop_type, planted_at, expected_harvest_at FROM zones WHERE farm_id = ?",
        (farm_id,),
    )
    today = date.today()
    for z in zones:
        if z.get("planted_at") and z.get("expected_harvest_at"):
            continue
        if z.get("planted_at"):
            crop_meta = lookup_crop((z.get("crop_type") or "tomato").lower())
            dtm = crop_meta["days_to_maturity"] if crop_meta else 75
            planted = _parse_date(z["planted_at"]) or today
            harvest = planted + timedelta(days=dtm)
            execute(
                "UPDATE zones SET expected_harvest_at = ? WHERE id = ?",
                (harvest.isoformat(), z["id"]),
            )
            continue
        crop = (z.get("crop_type") or "tomato").lower()
        offset = _DEFAULT_PLANT_OFFSET.get(crop, 50)
        planted = today - timedelta(days=offset)
        crop_meta = lookup_crop(crop)
        dtm = crop_meta["days_to_maturity"] if crop_meta else 75
        harvest = planted + timedelta(days=dtm)
        execute(
            "UPDATE zones SET planted_at = ?, expected_harvest_at = ? WHERE id = ?",
            (planted.isoformat(), harvest.isoformat(), z["id"]),
        )


def load_catalog() -> dict:
    global _catalog
    if _catalog is None:
        _catalog = json.loads(_CATALOG_PATH.read_text())
    return _catalog


def list_crops(search: str | None = None, category: str | None = None) -> list[dict]:
    crops = load_catalog()["crops"]
    if search:
        q = search.lower()
        crops = [c for c in crops if q in c["slug"] or q in c["name"].lower()]
    if category:
        crops = [c for c in crops if c["category"] == category]
    return crops


def lookup_crop(crop_type: str) -> dict | None:
    slug = crop_type.lower().strip().replace(" ", "_")
    crops = {c["slug"]: c for c in load_catalog()["crops"]}
    if slug in crops:
        return crops[slug]
    for c in load_catalog()["crops"]:
        if c["slug"] in slug or slug in c["slug"]:
            return c
    return None


def _parse_date(s: str | None) -> date | None:
    if not s:
        return None
    try:
        return date.fromisoformat(s[:10])
    except ValueError:
        return None


def _status(days_left: int, health: float | None) -> str:
    if health is not None and health < 50:
        return "at_risk"
    if days_left < 0:
        return "overdue"
    if days_left <= 7:
        return "ready"
    if days_left <= 21:
        return "soon"
    return "growing"


def build_harvest_plan(farm_id: str) -> dict:
    ensure_zone_plant_dates(farm_id)
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        return {"error": "Farm not found"}

    zones = query_all("SELECT * FROM zones WHERE farm_id = ? ORDER BY marker_id", (farm_id,))
    scores = get_latest_zone_scores(farm_id)
    profit = get_latest_profit(farm_id)
    profit_by_zone = {p["zone_id"]: p for p in profit.get("zones", [])}
    today = date.today()
    catalog = load_catalog()

    entries = []
    total_projected_revenue = 0.0
    total_acreage = 0.0

    for z in zones:
        crop_slug = (z.get("crop_type") or "tomato").lower()
        crop_meta = lookup_crop(crop_slug) or lookup_crop("tomato") or catalog["crops"][0]
        planted = _parse_date(z.get("planted_at"))
        if not planted:
            offset = _DEFAULT_PLANT_OFFSET.get(crop_slug, 50)
            planted = today - timedelta(days=offset)

        dtm = crop_meta["days_to_maturity"]
        harvest_start = _parse_date(z.get("expected_harvest_at")) or (planted + timedelta(days=dtm))
        harvest_end = harvest_start + timedelta(days=crop_meta.get("harvest_window_days", 14))
        days_left = (harvest_start - today).days
        days_grown = (today - planted).days
        progress = min(100, max(0, round(days_grown / dtm * 100)))

        zs = scores.get(z["id"], {})
        health = zs.get("score")
        zp = profit_by_zone.get(z["id"], {})
        projected_yield = zp.get("expected_yield", 0)
        projected_revenue = zp.get("revenue", 0)
        acreage = z.get("acreage") or 0.1

        total_projected_revenue += projected_revenue
        total_acreage += acreage

        entries.append(
            {
                "zone_id": z["id"],
                "crop_type": crop_slug,
                "crop_name": crop_meta["name"],
                "crop_category": crop_meta["category"],
                "acreage": acreage,
                "planted_at": planted.isoformat(),
                "harvest_start": harvest_start.isoformat(),
                "harvest_end": harvest_end.isoformat(),
                "days_to_maturity": dtm,
                "days_left": days_left,
                "days_grown": days_grown,
                "progress_pct": progress,
                "harvest_window_days": crop_meta.get("harvest_window_days", 14),
                "season": crop_meta.get("season", "summer"),
                "status": _status(days_left, health),
                "health_score": health,
                "projected_yield": round(projected_yield, 1),
                "projected_revenue": round(projected_revenue, 2),
                "yield_unit": "lb",
                "action": _action(days_left, health, crop_meta["name"]),
            }
        )

    entries.sort(key=lambda e: e["days_left"])

    ready = [e for e in entries if e["status"] in ("ready", "overdue")]
    soon = [e for e in entries if e["status"] == "soon"]
    at_risk = [e for e in entries if e["status"] == "at_risk"]

    return {
        "farm_id": farm_id,
        "farm_name": farm["name"],
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "dataset": catalog.get("source"),
        "crop_count": len(catalog["crops"]),
        "total_acreage": round(total_acreage, 2),
        "total_projected_revenue": round(total_projected_revenue, 2),
        "summary": _plan_summary(entries, ready, soon, at_risk),
        "zones": entries,
        "upcoming": ready + soon,
        "at_risk": at_risk,
    }


def _action(days_left: int, health: float | None, crop_name: str) -> str:
    if health is not None and health < 50:
        return f"Treat zone before harvest — {crop_name} yield at risk"
    if days_left < 0:
        return f"Harvest {crop_name} now — window may be closing"
    if days_left <= 7:
        return f"Prepare harvest crew for {crop_name}"
    if days_left <= 21:
        return f"Scout {crop_name} for ripeness; line up buyers"
    return f"Monitor growth; {days_left} days to harvest window"


def _plan_summary(entries: list, ready: list, soon: list, at_risk: list) -> str:
    if not entries:
        return "No plantation zones configured."
    parts = [f"{len(entries)} zones across {len({e['crop_type'] for e in entries})} crop types."]
    if ready:
        ids = ", ".join(e["zone_id"] for e in ready)
        parts.append(f"Harvest-ready: {ids}.")
    if soon:
        ids = ", ".join(e["zone_id"] for e in soon)
        parts.append(f"Coming up (≤21 days): {ids}.")
    if at_risk:
        ids = ", ".join(e["zone_id"] for e in at_risk)
        parts.append(f"Yield at risk — treat before harvest: {ids}.")
    return " ".join(parts)


def update_zone_crop(farm_id: str, zone_id: str, crop_type: str, planted_at: str | None = None) -> dict:
    migrate_harvest_columns()
    zone = query_one("SELECT * FROM zones WHERE id = ? AND farm_id = ?", (zone_id, farm_id))
    if not zone:
        return {"error": "Zone not found"}

    crop_meta = lookup_crop(crop_type)
    if not crop_meta:
        return {"error": f"Crop '{crop_type}' not in catalog"}

    planted = _parse_date(planted_at) or date.today()
    harvest = planted + timedelta(days=crop_meta["days_to_maturity"])
    execute(
        "UPDATE zones SET crop_type = ?, planted_at = ?, expected_harvest_at = ? WHERE id = ?",
        (crop_meta["slug"], planted.isoformat(), harvest.isoformat(), zone_id),
    )
    return build_harvest_plan(farm_id)
