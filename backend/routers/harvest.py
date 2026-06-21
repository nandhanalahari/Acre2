from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.harvest import build_harvest_plan, list_crops, load_catalog, update_zone_crop

router = APIRouter(tags=["harvest"])


@router.get("/api/crops/catalog")
def crop_catalog(search: str | None = None, category: str | None = None):
    meta = load_catalog()
    crops = list_crops(search, category)
    categories = sorted({c["category"] for c in meta["crops"]})
    return {
        "source": meta["source"],
        "total": len(meta["crops"]),
        "categories": categories,
        "crops": crops,
    }


@router.get("/api/farms/{farm_id}/harvest-plan")
def farm_harvest_plan(farm_id: str):
    plan = build_harvest_plan(farm_id)
    if plan.get("error"):
        raise HTTPException(404, plan["error"])
    return plan


class ZoneCropUpdate(BaseModel):
    crop_type: str
    planted_at: str | None = None


@router.patch("/api/farms/{farm_id}/zones/{zone_id}/crop")
def patch_zone_crop(farm_id: str, zone_id: str, body: ZoneCropUpdate):
    result = update_zone_crop(farm_id, zone_id, body.crop_type, body.planted_at)
    if result.get("error"):
        raise HTTPException(400, result["error"])
    return result
