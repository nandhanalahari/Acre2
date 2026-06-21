from __future__ import annotations

import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile

from backend.config import UPLOAD_DIR
from backend.db import execute, query_one
from backend.services.aerial import get_aerial_view, process_aerial

router = APIRouter(prefix="/api/farms", tags=["aerial"])


@router.get("/{farm_id}/aerial")
def aerial_view(farm_id: str):
    view = get_aerial_view(farm_id)
    if view.get("error"):
        raise HTTPException(404, view["error"])
    return view


@router.post("/{farm_id}/aerial")
async def upload_aerial(
    farm_id: str,
    background_tasks: BackgroundTasks,
    image: UploadFile = File(...),
):
    farm = query_one("SELECT id FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    photo_id = str(uuid.uuid4())
    ext = Path(image.filename or "aerial.jpg").suffix or ".jpg"
    dest = UPLOAD_DIR / f"aerial-{photo_id}{ext}"
    content = await image.read()
    dest.write_bytes(content)

    image_url = f"/uploads/aerial-{photo_id}{ext}"
    now = datetime.now(timezone.utc).isoformat()

    execute(
        """INSERT INTO photos (id, farm_id, zone_id, captured_at, uploaded_at, image_url, source)
           VALUES (?, ?, NULL, ?, ?, ?, 'aerial_upload')""",
        (photo_id, farm_id, now, now, image_url),
    )

    background_tasks.add_task(process_aerial, farm_id, dest, image_url)

    return {"queued": True, "image_url": image_url, "message": "Analyzing bird's eye view…"}


@router.post("/{farm_id}/aerial/sync")
async def upload_aerial_sync(farm_id: str, image: UploadFile = File(...)):
    """Synchronous aerial processing for demo reliability."""
    farm = query_one("SELECT id FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    photo_id = str(uuid.uuid4())
    ext = Path(image.filename or "aerial.jpg").suffix or ".jpg"
    dest = UPLOAD_DIR / f"aerial-{photo_id}{ext}"
    content = await image.read()
    dest.write_bytes(content)
    image_url = f"/uploads/aerial-{photo_id}{ext}"

    return process_aerial(farm_id, dest, image_url)
