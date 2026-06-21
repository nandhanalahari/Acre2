"""Schema migrations for onboarding + aerial analysis."""

from __future__ import annotations

from backend.db import execute, query_all


def migrate_v2():
    farm_cols = {r["name"] for r in query_all("PRAGMA table_info(farms)")}
    for col, ddl in [
        ("total_acres", "ALTER TABLE farms ADD COLUMN total_acres REAL"),
        ("primary_crops", "ALTER TABLE farms ADD COLUMN primary_crops TEXT"),
        ("onboarding_complete", "ALTER TABLE farms ADD COLUMN onboarding_complete INTEGER DEFAULT 0"),
        ("aerial_image_url", "ALTER TABLE farms ADD COLUMN aerial_image_url TEXT"),
        ("farm_notes", "ALTER TABLE farms ADD COLUMN farm_notes TEXT"),
    ]:
        if col not in farm_cols:
            execute(ddl)

    execute(
        """CREATE TABLE IF NOT EXISTS aerial_analyses (
            id              TEXT PRIMARY KEY,
            farm_id         TEXT NOT NULL REFERENCES farms(id),
            image_url       TEXT NOT NULL,
            analyzed_at     TEXT DEFAULT (datetime('now')),
            markers         TEXT,
            heatmap         TEXT,
            zone_factors    TEXT,
            model           TEXT DEFAULT 'gemini-vision'
        )"""
    )
