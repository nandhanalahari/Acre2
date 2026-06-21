from __future__ import annotations

import logging
from datetime import datetime, timezone

import httpx

from backend.config import ARIZE_API_KEY, ARIZE_DASHBOARD_URL, ARIZE_SPACE_KEY

logger = logging.getLogger(__name__)
_detection_log: list[dict] = []


def log_detection(
    model_id: str,
    class_name: str,
    confidence: float,
    zone_id: str,
    photo_id: str,
):
    entry = {
        "model_id": model_id,
        "class_name": class_name,
        "confidence": confidence,
        "zone_id": zone_id,
        "photo_id": photo_id,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    _detection_log.append(entry)
    logger.info("Arize log: %s", entry)

    if ARIZE_API_KEY:
        try:
            _send_to_arize(entry)
        except Exception as e:
            logger.warning("Arize send failed: %s", e)


def _send_to_arize(entry: dict):
    """Best-effort Arize logging via public edge API."""
    headers = {
        "Authorization": f"Bearer {ARIZE_API_KEY}",
        "Content-Type": "application/json",
    }
    if ARIZE_SPACE_KEY:
        headers["space_key"] = ARIZE_SPACE_KEY

    payload = {
        "model_id": entry["model_id"],
        "prediction_id": entry["photo_id"],
        "timestamp": entry["timestamp"],
        "features": {"zone_id": entry["zone_id"]},
        "prediction_label": entry["class_name"],
        "prediction_score": entry["confidence"],
    }

    with httpx.Client(timeout=10) as client:
        client.post(
            "https://api.arize.com/v1/predictions",
            headers=headers,
            json=payload,
        )


def get_recent_detections(limit: int = 50) -> list[dict]:
    return _detection_log[-limit:]


def get_dashboard_url() -> str:
    return ARIZE_DASHBOARD_URL
