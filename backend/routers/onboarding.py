from __future__ import annotations

import json
import uuid

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.db import execute, query_one

router = APIRouter(prefix="/api/farms", tags=["onboarding"])


class OnboardingBody(BaseModel):
    name: str = Field(min_length=1)
    location: str = ""
    total_acres: float = Field(gt=0, le=5000)
    primary_crops: list[str] = Field(min_length=1)
    zone_count: int = Field(default=6, ge=2, le=12)
    notes: str = ""


@router.get("/{farm_id}/profile")
def get_profile(farm_id: str):
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")
    crops = []
    if farm.get("primary_crops"):
        try:
            crops = json.loads(farm["primary_crops"])
        except json.JSONDecodeError:
            crops = [farm["primary_crops"]]
    return {
        "farm_id": farm_id,
        "name": farm["name"],
        "location": farm.get("location"),
        "total_acres": farm.get("total_acres"),
        "primary_crops": crops,
        "onboarding_complete": bool(farm.get("onboarding_complete")),
        "aerial_image_url": farm.get("aerial_image_url"),
        "notes": farm.get("farm_notes"),
    }


@router.post("/{farm_id}/onboarding")
def complete_onboarding(farm_id: str, body: OnboardingBody):
    farm = query_one("SELECT id FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    acre_per_zone = body.total_acres / body.zone_count
    execute(
        """UPDATE farms SET name = ?, location = ?, total_acres = ?, primary_crops = ?,
           farm_notes = ?, onboarding_complete = 1 WHERE id = ?""",
        (
            body.name,
            body.location,
            body.total_acres,
            json.dumps(body.primary_crops),
            body.notes,
            farm_id,
        ),
    )

    zones = _zone_grid(body.zone_count)
    crops_cycle = body.primary_crops
    for i, (zid, mx, my, mw, mh) in enumerate(zones):
        crop = crops_cycle[i % len(crops_cycle)]
        existing = query_one("SELECT id FROM zones WHERE id = ? AND farm_id = ?", (zid, farm_id))
        if existing:
            execute(
                "UPDATE zones SET crop_type = ?, acreage = ?, map_x = ?, map_y = ?, map_w = ?, map_h = ? WHERE id = ?",
                (crop, round(acre_per_zone, 3), mx, my, mw, mh, zid),
            )
        else:
            execute(
                """INSERT INTO zones (id, farm_id, marker_id, crop_type, acreage, map_x, map_y, map_w, map_h)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (zid, farm_id, i, crop, round(acre_per_zone, 3), mx, my, mw, mh),
            )

    return get_profile(farm_id)


def _zone_grid(n: int) -> list[tuple[str, float, float, float, float]]:
    """2-row grid layout matching bird's eye map."""
    layouts = {
        6: [
            ("Z1", 0.21, 0.29, 0.26, 0.34),
            ("Z2", 0.50, 0.28, 0.24, 0.36),
            ("Z3", 0.79, 0.30, 0.26, 0.32),
            ("Z4", 0.24, 0.67, 0.28, 0.30),
            ("Z5", 0.54, 0.68, 0.24, 0.28),
            ("Z6", 0.82, 0.66, 0.24, 0.32),
        ],
    }
    if n in layouts:
        return layouts[n][:n]
    # generic grid
    cols = min(3, n)
    rows = (n + cols - 1) // cols
    out = []
    for i in range(n):
        r, c = divmod(i, cols)
        mw, mh = 0.8 / cols, 0.8 / rows
        mx = 0.1 + (c + 0.5) * (0.8 / cols)
        my = 0.1 + (r + 0.5) * (0.8 / rows)
        out.append((f"Z{i + 1}", round(mx, 2), round(my, 2), round(mw, 2), round(mh, 2)))
    return out
