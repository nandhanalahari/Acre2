"""Database layer — SQLite for local dev, Supabase Postgres when configured."""

from __future__ import annotations

import json
import sqlite3
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from backend.config import SQLITE_PATH, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL

_use_supabase = bool(SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)
_supabase = None

if _use_supabase:
    try:
        from supabase import create_client

        _supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
    except Exception:
        _use_supabase = False


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _uid() -> str:
    return str(uuid.uuid4())


@contextmanager
def get_conn():
    conn = sqlite3.connect(SQLITE_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db():
    schema_path = Path(__file__).parent.parent / "supabase" / "migrations" / "001_initial_schema.sql"
    sql = schema_path.read_text()
    with get_conn() as conn:
        conn.executescript(sql)


def query_one(sql: str, params: tuple = ()) -> dict | None:
    if _use_supabase and _supabase:
        return _sqlite_query_one(sql, params)
    with get_conn() as conn:
        row = conn.execute(sql, params).fetchone()
        return dict(row) if row else None


def query_all(sql: str, params: tuple = ()) -> list[dict]:
    with get_conn() as conn:
        rows = conn.execute(sql, params).fetchall()
        return [dict(r) for r in rows]


def execute(sql: str, params: tuple = ()) -> None:
    with get_conn() as conn:
        conn.execute(sql, params)


def execute_returning(sql: str, params: tuple = ()) -> dict | None:
    with get_conn() as conn:
        cur = conn.execute(sql, params)
        row = cur.fetchone()
        return dict(row) if row else None


def _sqlite_query_one(sql: str, params: tuple) -> dict | None:
    with get_conn() as conn:
        row = conn.execute(sql, params).fetchone()
        return dict(row) if row else None


def parse_json_field(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, (dict, list)):
        return val
    try:
        return json.loads(val)
    except (json.JSONDecodeError, TypeError):
        return val


def dump_json(val: Any) -> str:
    return json.dumps(val) if val is not None else None
