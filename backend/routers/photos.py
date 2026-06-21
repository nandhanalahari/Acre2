from __future__ import annotations

import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, File, Form, HTTPException, UploadFile

from backend.config import UPLOAD_DIR
from backend.db import execute, query_one
from backend.services.vision import process_photo

router = APIRouter(prefix="/api", tags=["photos"])


@router.post("/photos")
async def upload_photo(
    background_tasks: BackgroundTasks,
    farm_id: str = Form(...),
    zone_id: str | None = Form(None),
    image: UploadFile = File(...),
):
    farm = query_one("SELECT id FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    photo_id = str(uuid.uuid4())
    ext = Path(image.filename or "photo.jpg").suffix or ".jpg"
    dest = UPLOAD_DIR / f"{photo_id}{ext}"
    content = await image.read()
    dest.write_bytes(content)

    now = datetime.now(timezone.utc).isoformat()
    image_url = f"/uploads/{photo_id}{ext}"

    execute(
        """INSERT INTO photos (id, farm_id, zone_id, captured_at, uploaded_at, image_url, source)
           VALUES (?, ?, ?, ?, ?, ?, 'field_photo')""",
        (photo_id, farm_id, zone_id, now, now, image_url),
    )

    background_tasks.add_task(process_photo, photo_id, dest, farm_id, zone_id)

    return {"photo_ids": [photo_id], "queued_for_analysis": True}
