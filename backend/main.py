from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from backend.config import (
    GEMINI_API_KEY,
    OPENWEATHER_API_KEY,
    BROWSERBASE_API_KEY,
    CORS_ORIGINS,
    DEEPGRAM_API_KEY,
    REDIS_HOST,
    REDIS_PASSWORD,
    REDIS_URL,
    SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_URL,
    UPLOAD_DIR,
    ARIZE_DASHBOARD_URL,
    ARIZE_API_KEY,
)
from backend.db import query_all, execute
from backend.seed.gill_tract import seed_if_empty
from backend.seed.repair_demo import repair_gill_tract
from backend.services.redis_store import seed_rag_from_db
from backend.services.arize_log import get_recent_detections

from backend.routers import farms, photos, reports, voice, agent, weather, harvest, onboarding, aerial

app = FastAPI(title="Acre Cloud API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(farms.router)
app.include_router(photos.router)
app.include_router(reports.router)
app.include_router(voice.router)
app.include_router(agent.router)
app.include_router(weather.router)
app.include_router(harvest.router)
app.include_router(onboarding.router)
app.include_router(aerial.router)

app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")


@app.on_event("startup")
def startup():
    from backend.services.harvest import migrate_harvest_columns
    from backend.services.migrate_v2 import migrate_v2

    migrate_harvest_columns()
    migrate_v2()
    seed_if_empty()
    repair_gill_tract()
    execute(
        """UPDATE farms SET total_acres = COALESCE(total_acres, 2.0),
           primary_crops = COALESCE(primary_crops, '["tomato","lettuce","pepper"]')
           WHERE id = 'gill-tract-1'"""
    )
    treatments = query_all("SELECT * FROM treatments")
    economics = query_all("SELECT * FROM crop_economics")
    seed_rag_from_db(treatments, economics)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "service": "acre-cloud",
        "integrations": {
            "gemini": bool(GEMINI_API_KEY),
            "deepgram": bool(DEEPGRAM_API_KEY),
            "arize": bool(ARIZE_API_KEY),
            "browserbase": bool(BROWSERBASE_API_KEY),
            "redis": REDIS_URL != "redis://localhost:6379" or bool(REDIS_HOST),
            "redis_configured": bool(REDIS_HOST and REDIS_PASSWORD),
            "supabase": bool(SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY),
            "openweather": bool(OPENWEATHER_API_KEY),
        },
    }


@app.get("/api/arize/recent")
def arize_recent():
    return {"detections": get_recent_detections(), "dashboard_url": ARIZE_DASHBOARD_URL}


@app.post("/api/farms/{farm_id}/prices/refresh")
async def refresh_prices(farm_id: str):
    from backend.services.prices import update_live_prices

    return await update_live_prices(farm_id)
