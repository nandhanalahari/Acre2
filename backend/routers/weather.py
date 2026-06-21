from __future__ import annotations

from fastapi import APIRouter

from backend.services.weather import cache_weather, fetch_weather, get_latest_weather, _spray_window

router = APIRouter(prefix="/api/farms", tags=["weather"])


@router.get("/{farm_id}/weather")
async def farm_weather(farm_id: str, refresh: bool = False):
    if refresh:
        data = await cache_weather(farm_id)
    else:
        cached = get_latest_weather(farm_id)
        if cached.get("recorded_at") and cached.get("source") != "fallback":
            data = await fetch_weather(farm_id)
            data["recorded_at"] = cached.get("recorded_at")
        else:
            data = await cache_weather(farm_id)

    spray = data.get("spray_window") or _spray_window(data)
    return {
        "temperature_c": data.get("temperature_c"),
        "humidity_pct": data.get("humidity_pct"),
        "precipitation_mm": data.get("precipitation_mm", 0),
        "wind_mph": data.get("wind_mph"),
        "condition": data.get("condition", "clouds"),
        "description": data.get("description", ""),
        "location": data.get("location", "Gill Tract Community Farm, Albany CA"),
        "source": data.get("source", "openweather"),
        "recorded_at": data.get("recorded_at"),
        "spray_window": spray,
        "forecast": data.get("forecast", []),
        "field_notes": data.get("field_notes", []),
    }
