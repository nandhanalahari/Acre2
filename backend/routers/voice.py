from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from backend.config import DEEPGRAM_API_KEY
from backend.db import query_one
from backend.routers.reports import latest_report

router = APIRouter(prefix="/api/farms", tags=["voice"])


class VoiceRequest(BaseModel):
    text: str | None = None


@router.post("/{farm_id}/voice")
async def voice_briefing(farm_id: str, body: VoiceRequest | None = None):
    text = body.text if body else None
    if not text:
        report = latest_report(farm_id)
        if not report.get("report"):
            raise HTTPException(404, "No report to read")
        text = report["report"]["ai_summary"]

    if not DEEPGRAM_API_KEY:
        return {"audio_url": None, "text": text, "mode": "text_only"}

    try:
        import httpx

        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                "https://api.deepgram.com/v1/speak?model=aura-asteria-en",
                headers={
                    "Authorization": f"Token {DEEPGRAM_API_KEY}",
                    "Content-Type": "application/json",
                },
                json={"text": text},
            )
            resp.raise_for_status()
            return Response(
                content=resp.content,
                media_type="audio/mpeg",
                headers={"Content-Disposition": "inline; filename=briefing.mp3"},
            )
    except Exception as e:
        return {"audio_url": None, "text": text, "mode": "text_only", "error": str(e)}
