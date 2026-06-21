from __future__ import annotations

import json
import logging
from typing import Any

from backend.config import REDIS_URL

logger = logging.getLogger(__name__)
_redis = None
_memory: dict[str, list] = {}
_vectors: list[dict] = []


def _get_redis():
    global _redis
    if _redis is not None:
        return _redis
    try:
        import redis

        client = redis.from_url(
            REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
        client.ping()
        _redis = client
        return _redis
    except Exception as e:
        logger.info("Redis unavailable, using in-memory fallback: %s", e)
        return None


def index_knowledge(doc_id: str, text: str, metadata: dict):
    entry = {"id": doc_id, "text": text, "metadata": metadata}
    _vectors.append(entry)
    r = _get_redis()
    if r:
        try:
            r.hset(f"acre:doc:{doc_id}", mapping={"text": text, "meta": json.dumps(metadata)})
            r.sadd("acre:docs", doc_id)
        except Exception:
            pass


def seed_rag_from_db(treatments: list[dict], economics: list[dict]):
    """Populate in-memory RAG index; Redis sync is best-effort and non-blocking."""
    for t in treatments:
        text = (
            f"{t.get('class_name')}: pesticide {t.get('pesticide_name')}, "
            f"organic alt {t.get('organic_alternative')}. {t.get('application_notes', '')}"
        )
        _vectors.append(
            {"id": f"treatment-{t['id']}", "text": text, "metadata": {"type": "treatment", **t}}
        )

    for e in economics:
        text = (
            f"{e.get('crop_type')}: yield {e.get('baseline_yield_per_acre')} {e.get('unit')}/acre, "
            f"price ${e.get('market_price_per_unit')}/{e.get('unit')}, "
            f"input cost ${e.get('input_cost_per_acre')}/acre. Source: {e.get('price_source')}"
        )
        _vectors.append(
            {"id": f"econ-{e['id']}", "text": text, "metadata": {"type": "economics", **e}}
        )

    r = _get_redis()
    if not r:
        return
    for doc in _vectors:
        try:
            r.hset(
                f"acre:doc:{doc['id']}",
                mapping={"text": doc["text"], "meta": json.dumps(doc["metadata"])},
            )
            r.sadd("acre:docs", doc["id"])
        except Exception:
            break


def retrieve_context(query: str, top_k: int = 3) -> str:
    """Simple keyword RAG — upgradeable to vector search with Redis Stack."""
    q = query.lower()
    scored = []
    for doc in _vectors:
        text = doc["text"].lower()
        score = sum(1 for word in q.split() if len(word) > 3 and word in text)
        if score > 0:
            scored.append((score, doc["text"]))
    scored.sort(key=lambda x: -x[0])
    return "\n".join(t for _, t in scored[:top_k])


def store_memory(farm_id: str, role: str, content: str):
    key = f"acre:memory:{farm_id}"
    entry = {"role": role, "content": content}
    _memory.setdefault(farm_id, []).append(entry)
    _memory[farm_id] = _memory[farm_id][-10:]

    r = _get_redis()
    if r:
        try:
            r.lpush(key, json.dumps(entry))
            r.ltrim(key, 0, 9)
        except Exception:
            pass


def get_memory(farm_id: str) -> str:
    r = _get_redis()
    if r:
        try:
            items = r.lrange(f"acre:memory:{farm_id}", 0, 9)
            return "\n".join(json.loads(i)["content"] for i in reversed(items))
        except Exception:
            pass
    items = _memory.get(farm_id, [])
    return "\n".join(i["content"] for i in items)


def store_report_memory(farm_id: str, summary: str):
    store_memory(farm_id, "report", summary)
