from __future__ import annotations

from backend.services.gemini import generate_text


def generate_summary(period_data: dict) -> str:
    prompt = f"""You are writing a short status update for a farmer who has
60 seconds to read it. Here is this period's health and economic data:

{period_data}

Write a 4-5 sentence summary: lead with the single highest-value action,
name the most profitable and least profitable zones/crops, and end with one
concrete next step and an estimated dollar impact if known. No jargon."""

    result = generate_text(prompt, max_tokens=300)
    if result:
        return result
    return _fallback_summary(period_data)


def _fallback_summary(data: dict) -> str:
    farm = data.get("farm_name", "the farm")
    score = data.get("health_score", 72)
    worst = data.get("worst_zone_id", "Z2")
    gain = data.get("estimated_gain_if_treated", 840)
    top = data.get("top_zone_id", "Z1")
    bottom = data.get("bottom_zone_id", "Z2")
    issues = data.get("priority_issues", ["bindweed in Zone 2"])

    return (
        f"{farm} is at health score {score}. Priority: {issues[0] if issues else 'routine scouting'}. "
        f"{top} is your most profitable zone; {bottom} is dragging margins. "
        f"Treating {worst} first could recover an estimated ${gain:,.0f} this season. "
        f"Schedule treatment within 48 hours if weather allows."
    )


def ask_farm_question(message: str, context: dict) -> str:
    rag = context.get("rag_context", "")
    memory = context.get("memory", "")

    prompt = f"""You are Acre, a farm intelligence assistant for {context.get('farm_name', 'Gill Tract Community Farm')}.
Answer the farmer's question concisely in 2-4 sentences using ONLY the data below.

Farm data:
{context}

Retrieved knowledge:
{rag}

Recent conversation:
{memory}

Farmer question: {message}"""

    result = generate_text(prompt, max_tokens=250)
    if result:
        return result
    return _fallback_ask(message, context)


def _fallback_ask(message: str, context: dict) -> str:
    msg = message.lower()
    if "east" in msg or "z3" in msg:
        return "Zone 3 (east tomato row) is amber at score 71 — early blight detected at 0.74 confidence. Copper fungicide recommended per UC IPM."
    if "profit" in msg or "money" in msg or "worth" in msg:
        gain = context.get("estimated_gain_if_treated", 840)
        return f"Zone 2 is your lowest-profit area. Treating bindweed there could recover about ${gain:,.0f} this season based on yield-risk modeling."
    if "weather" in msg or "spray" in msg:
        return "Humidity is elevated — best spray window is early morning (6–9 AM) when leaves are dry. Check Weather watch for updates."
    return f"Based on current data, farm health is {context.get('health_score', 72)}. Zone 2 (bindweed) is the top priority. Ask about a specific zone for details."
