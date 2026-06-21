from __future__ import annotations

import logging
from collections import defaultdict
from datetime import datetime, timezone

import httpx

from backend.config import OPENWEATHER_API_KEY
from backend.db import execute, query_one

logger = logging.getLogger(__name__)

OW_BASE = "https://api.openweathermap.org/data/2.5"


def _fallback_weather() -> dict:
    return {
        "temperature_c": 18.5,
        "humidity_pct": 72,
        "precipitation_mm": 0,
        "wind_mph": 8,
        "condition": "clouds",
        "description": "Partly cloudy",
        "source": "fallback",
    }


def _spray_window(data: dict) -> dict:
    h = data.get("humidity_pct", 70) or 70
    precip = data.get("precipitation_mm", 0) or 0
    wind = data.get("wind_mph", 0) or 0
    if precip > 0.5:
        return {"status": "closed", "reason": "Precipitation expected — hold sprays"}
    if h > 85:
        return {"status": "marginal", "reason": "High humidity — spray early AM only"}
    if wind > 18:
        return {"status": "marginal", "reason": "Windy — drift risk; wait for calmer window"}
    return {"status": "open", "reason": "Good conditions for treatment window 6–9 AM"}


def _condition_from_id(wid: int) -> str:
    if wid >= 200 and wid < 600:
        return "rain"
    if wid == 800:
        return "clear"
    return "clouds"


async def fetch_weather(farm_id: str) -> dict:
    farm = query_one("SELECT latitude, longitude, name, location FROM farms WHERE id = ?", (farm_id,))
    if not farm or not farm.get("latitude"):
        return _fallback_weather()

    if not OPENWEATHER_API_KEY:
        return await _fetch_open_meteo(farm["latitude"], farm["longitude"])

    lat, lon = farm["latitude"], farm["longitude"]
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            current_resp = await client.get(
                f"{OW_BASE}/weather",
                params={"lat": lat, "lon": lon, "appid": OPENWEATHER_API_KEY, "units": "metric"},
            )
            forecast_resp = await client.get(
                f"{OW_BASE}/forecast",
                params={"lat": lat, "lon": lon, "appid": OPENWEATHER_API_KEY, "units": "metric"},
            )
            current_resp.raise_for_status()
            forecast_resp.raise_for_status()
            current = current_resp.json()
            forecast = forecast_resp.json()

        main = current.get("main", {})
        wind = current.get("wind", {})
        weather0 = (current.get("weather") or [{}])[0]
        rain = current.get("rain", {}).get("1h", 0) or 0

        result = {
            "temperature_c": main.get("temp"),
            "humidity_pct": main.get("humidity"),
            "precipitation_mm": rain,
            "wind_mph": round((wind.get("speed") or 0) * 2.237, 1),
            "condition": _condition_from_id(weather0.get("id", 801)),
            "description": weather0.get("description", ""),
            "location": farm.get("location") or "Gill Tract Community Farm",
            "source": "openweather",
            "forecast": _aggregate_forecast(forecast.get("list", [])),
            "field_notes": _field_notes(main, wind, rain),
        }
        return result
    except Exception as e:
        logger.warning("OpenWeather failed: %s", e)
        return await _fetch_open_meteo(lat, lon)


async def _fetch_open_meteo(lat: float, lon: float) -> dict:
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        "&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m"
        "&timezone=America/Los_Angeles"
    )
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            resp = await client.get(url)
            resp.raise_for_status()
            c = resp.json().get("current", {})
            return {
                "temperature_c": c.get("temperature_2m"),
                "humidity_pct": c.get("relative_humidity_2m"),
                "precipitation_mm": c.get("precipitation", 0),
                "wind_mph": round((c.get("wind_speed_10m") or 0) * 2.237, 1),
                "condition": "clouds",
                "description": "Open-Meteo fallback",
                "source": "open-meteo",
                "forecast": [],
                "field_notes": [],
            }
    except Exception:
        return _fallback_weather()


def _aggregate_forecast(items: list) -> list[dict]:
    by_day: dict[str, list] = defaultdict(list)
    for item in items:
        day = item.get("dt_txt", "")[:10]
        if day:
            by_day[day].append(item)

    days = sorted(by_day.keys())[:5]
    labels = ["Today", "Tomorrow", "Wed", "Thu", "Fri", "Sat", "Sun"]
    result = []
    for i, day in enumerate(days):
        chunks = by_day[day]
        temps = [c["main"]["temp"] for c in chunks if c.get("main")]
        humidities = [c["main"]["humidity"] for c in chunks if c.get("main")]
        winds = [(c.get("wind") or {}).get("speed", 0) * 2.237 for c in chunks]
        rains = [sum((c.get("rain") or {}).values()) for c in chunks]
        wid = (chunks[len(chunks) // 2].get("weather") or [{}])[0].get("id", 801)
        precip_pct = min(100, int(sum(rains) * 15))
        spray_ok = precip_pct < 30 and max(humidities or [0]) < 85

        dt = datetime.strptime(day, "%Y-%m-%d")
        label = labels[i] if i < len(labels) else dt.strftime("%a")

        result.append(
            {
                "date": day,
                "label": label,
                "high_c": max(temps) if temps else None,
                "low_c": min(temps) if temps else None,
                "precip_pct": precip_pct,
                "wind_mph": round(max(winds) if winds else 0, 1),
                "condition": _condition_from_id(wid),
                "spray_ok": spray_ok,
                "spray_note": "Morning window looks good" if spray_ok else "Hold sprays — wet or humid",
            }
        )
    return result


def _field_notes(main: dict, wind: dict, rain: float) -> list[str]:
    notes = []
    h = main.get("humidity", 0)
    t = main.get("temp", 0)
    if h > 80:
        notes.append("High humidity favors fungal disease — scout tomato rows for early blight.")
    if rain > 0.2:
        notes.append("Recent rain — delay foliar sprays until leaves dry.")
    if (wind.get("speed") or 0) > 8:
        notes.append("Windy conditions increase spray drift; spot-treat only if urgent.")
    if t > 28:
        notes.append("Heat stress risk — prioritize irrigation on Z2 bindweed zone before treatment.")
    if not notes:
        notes.append("Conditions favorable for morning scouting walk at Gill Tract.")
    return notes


async def cache_weather(farm_id: str) -> dict:
    import uuid

    w = await fetch_weather(farm_id)
    now = datetime.now(timezone.utc).isoformat()
    execute(
        """INSERT INTO weather_readings (id, farm_id, recorded_at, temperature_c,
           humidity_pct, precipitation_mm, source)
           VALUES (?, ?, ?, ?, ?, ?, ?)""",
        (
            str(uuid.uuid4()),
            farm_id,
            now,
            w.get("temperature_c"),
            w.get("humidity_pct"),
            w.get("precipitation_mm", 0),
            w.get("source", "openweather"),
        ),
    )
    return {**w, "recorded_at": now}


def get_latest_weather(farm_id: str) -> dict:
    row = query_one(
        """SELECT * FROM weather_readings WHERE farm_id = ?
           ORDER BY recorded_at DESC LIMIT 1""",
        (farm_id,),
    )
    if row:
        base = dict(row)
        base["spray_window"] = _spray_window(base)
        return base
    fb = _fallback_weather()
    return {**fb, "recorded_at": None, "spray_window": _spray_window(fb)}
