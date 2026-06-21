from __future__ import annotations

import base64
import json
import logging
import mimetypes
import re
from pathlib import Path
from typing import Any

import httpx

from backend.config import GEMINI_API_KEY, GEMINI_MODEL

logger = logging.getLogger(__name__)

_API = "https://generativelanguage.googleapis.com/v1beta"


def _generate(parts: list[dict], max_tokens: int = 512, temperature: float = 0.4) -> str | None:
    if not GEMINI_API_KEY:
        return None
    models = [GEMINI_MODEL, "gemini-1.5-flash", "gemini-2.0-flash-lite"]
    seen = set()
    for model in models:
        if model in seen:
            continue
        seen.add(model)
        result = _call_model(model, parts, max_tokens, temperature)
        if result:
            return result
    return None


def _call_model(model: str, parts: list[dict], max_tokens: int, temperature: float) -> str | None:
    url = f"{_API}/models/{model}:generateContent"
    payload = {
        "contents": [{"parts": parts}],
        "generationConfig": {
            "maxOutputTokens": max_tokens,
            "temperature": temperature,
        },
    }
    try:
        with httpx.Client(timeout=60) as client:
            resp = client.post(url, params={"key": GEMINI_API_KEY}, json=payload)
            resp.raise_for_status()
            data = resp.json()
            candidates = data.get("candidates", [])
            if not candidates:
                return None
            parts_out = candidates[0].get("content", {}).get("parts", [])
            return "".join(p.get("text", "") for p in parts_out).strip()
    except Exception as e:
        logger.warning("Gemini API failed: %s", e)
        return None


def generate_text(prompt: str, max_tokens: int = 512) -> str | None:
    return _generate([{"text": prompt}], max_tokens=max_tokens)


def _parse_json(text: str) -> Any:
    text = text.strip()
    fence = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
    if fence:
        text = fence.group(1).strip()
    return json.loads(text)


def _image_part(image_path: Path) -> dict:
    mime, _ = mimetypes.guess_type(str(image_path))
    mime = mime or "image/jpeg"
    data = base64.b64encode(image_path.read_bytes()).decode("ascii")
    return {"inline_data": {"mime_type": mime, "data": data}}


def analyze_field_photo(image_path: Path, zone_hint: str | None = None) -> list[dict]:
    if not GEMINI_API_KEY or not image_path.exists():
        return []

    hint = f" Expected zone: {zone_hint}." if zone_hint else ""
    prompt = f"""You are an agronomy vision model for Gill Tract Community Farm (tomato, lettuce, pepper).
Analyze this field photo.{hint}

Return ONLY valid JSON, no markdown:
{{"detections": [{{"type": "weed|disease|pest", "class_name": "snake_case", "confidence": 0.0}}]}}

Use class names from: bindweed, lambsquarters, early_blight, late_blight, aphids, spider_mites.
If the crop looks healthy with no clear issues, return {{"detections": []}}.
Max 4 detections. Confidence between 0.5 and 0.95."""

    try:
        text = _generate(
            [{"text": prompt}, _image_part(image_path)],
            max_tokens=400,
            temperature=0.2,
        )
        if not text:
            return []
        data = _parse_json(text)
        valid = []
        for d in data.get("detections", []):
            if d.get("type") in ("weed", "disease", "pest") and d.get("class_name"):
                conf = float(d.get("confidence", 0.7))
                valid.append(
                    {
                        "type": d["type"],
                        "class_name": str(d["class_name"]).lower().replace(" ", "_"),
                        "confidence": round(min(0.95, max(0.5, conf)), 2),
                    }
                )
        return valid
    except Exception as e:
        logger.warning("Gemini vision failed: %s", e)
        return []


def analyze_aerial_photo(
    image_path: Path,
    crop_hint: str = "",
    acres: float = 2.0,
) -> dict | None:
    """Bird's-eye / drone orthomosaic — spatial weed/disease/pest detection."""
    if not GEMINI_API_KEY or not image_path.exists():
        return None

    zones_db = query_all("SELECT id, map_x, map_y, map_w, map_h FROM zones WHERE farm_id = 'gill-tract-1'")
    zone_layout = json.dumps(
        [{"zone_id": z["id"], "map_x": z["map_x"], "map_y": z["map_y"]} for z in zones_db]
    ) if zones_db else "[]"

    prompt = f"""You are a precision-ag aerial vision model (bird's eye / drone orthomosaic).
Farm: ~{acres} acres. Crops: {crop_hint or "mixed vegetables"}.
Known zone centers (normalized 0-1): {zone_layout}

Analyze the aerial image top-down. Detect weed patches, disease stress (yellowing/browning), pest damage.
Return ONLY valid JSON:
{{
  "zone_factors": [
    {{"zone_id": "Z1", "map_x": 0.21, "map_y": 0.29, "map_w": 0.26, "map_h": 0.34,
      "weed_pressure": 0-100, "disease_pressure": 0-100, "pest_pressure": 0-100}}
  ],
  "markers": [
    {{"type": "weed|disease|pest", "class_name": "snake_case", "map_x": 0.0-1.0, "map_y": 0.0-1.0,
      "count": 1-20, "confidence": 0.5-0.95, "label": "WEED x7"}}
  ]
}}

Place markers at cluster centers. Use class names: bindweed, lambsquarters, early_blight, aphids, spider_mites.
Assign pressures to nearest zones. Be conservative — only mark visible issues."""

    try:
        text = _generate(
            [{"text": prompt}, _image_part(image_path)],
            max_tokens=1200,
            temperature=0.15,
        )
        if not text:
            return None
        data = _parse_json(text)
        markers = []
        for m in data.get("markers", []):
            if m.get("type") not in ("weed", "disease", "pest"):
                continue
            count = int(m.get("count", 1))
            label = m.get("label") or f"{m['type'].upper()} x{count}"
            markers.append(
                {
                    "type": m["type"],
                    "class_name": str(m.get("class_name", "unknown")).lower(),
                    "map_x": float(min(1, max(0, m.get("map_x", 0.5)))),
                    "map_y": float(min(1, max(0, m.get("map_y", 0.5)))),
                    "count": count,
                    "confidence": round(min(0.95, max(0.5, float(m.get("confidence", 0.75)))), 2),
                    "label": label.upper().replace("_", " "),
                }
            )
        zone_factors = data.get("zone_factors", [])
        return {"markers": markers, "zone_factors": zone_factors}
    except Exception as e:
        logger.warning("Gemini aerial failed: %s", e)
        return None
