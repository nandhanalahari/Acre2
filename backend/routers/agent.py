from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.db import query_all, query_one
from backend.services.health import get_farm_score
from backend.services.profit import get_latest_profit
from backend.services.summary import ask_farm_question
from backend.services.redis_store import retrieve_context, get_memory, store_memory
from backend.services.weather import get_latest_weather

router = APIRouter(prefix="/api/farms", tags=["agent"])


class AskRequest(BaseModel):
    message: str


@router.post("/{farm_id}/ask")
def ask_acre(farm_id: str, body: AskRequest):
    farm = query_one("SELECT * FROM farms WHERE id = ?", (farm_id,))
    if not farm:
        raise HTTPException(404, "Farm not found")

    profit = get_latest_profit(farm_id)
    weather = get_latest_weather(farm_id)
    rag = retrieve_context(body.message)
    memory = get_memory(farm_id)

    context = {
        "farm_name": farm["name"],
        "health_score": get_farm_score(farm_id),
        "profit": profit,
        "weather": weather,
        "rag_context": rag,
        "memory": memory,
        "estimated_gain_if_treated": profit.get("estimated_gain_if_treated"),
        "worst_zone_id": profit.get("worst_zone_id"),
    }

    answer = ask_farm_question(body.message, context)
    store_memory(farm_id, "user", body.message)
    store_memory(farm_id, "assistant", answer)

    return {"answer": answer, "farm_id": farm_id}
