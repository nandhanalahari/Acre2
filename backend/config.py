import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")
load_dotenv(Path(__file__).parent.parent / "web" / ".env.local")

SUPABASE_URL = os.getenv("SUPABASE_URL", "") or os.getenv("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "") or os.getenv(
    "SUPABASE_SECRET_KEY", ""
)
DATABASE_URL = os.getenv("DATABASE_URL", "")

SQLITE_PATH = Path(__file__).parent / "acre.db"

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.0-flash")

ANTHROPIC_API_KEY = os.getenv("ANTHROPIC_API_KEY", "")  # legacy, unused
REDIS_PASSWORD = os.getenv("REDIS_PASSWORD", "")
REDIS_HOST = os.getenv("REDIS_HOST", "")
REDIS_PORT = os.getenv("REDIS_PORT", "6379")


def _resolve_redis_url() -> str:
    explicit = os.getenv("REDIS_URL", "").strip()
    if explicit.startswith("redis"):
        return explicit
    if REDIS_HOST and REDIS_PASSWORD:
        scheme = "rediss" if os.getenv("REDIS_TLS", "true").lower() == "true" else "redis"
        return f"{scheme}://default:{REDIS_PASSWORD}@{REDIS_HOST}:{REDIS_PORT}"
    if REDIS_PASSWORD and not REDIS_HOST:
        # Password-only: set REDIS_HOST from Redis Cloud public endpoint
        return "redis://localhost:6379"
    return os.getenv("REDIS_URL", "redis://localhost:6379")


REDIS_URL = _resolve_redis_url()
DEEPGRAM_API_KEY = os.getenv("DEEPGRAM_API_KEY", "")
ARIZE_SPACE_KEY = os.getenv("ARIZE_SPACE_KEY", "")
ARIZE_API_KEY = os.getenv("ARIZE_API_KEY", "")
BROWSERBASE_API_KEY = os.getenv("BROWSERBASE_API_KEY", "")
BROWSERBASE_PROJECT_ID = os.getenv("BROWSERBASE_PROJECT_ID", "")
ROBOFLOW_API_KEY = os.getenv("ROBOFLOW_API_KEY", "")
OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")

DEFAULT_FARM_ID = os.getenv("DEFAULT_FARM_ID", "gill-tract-1")
CORS_ORIGINS = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")

UPLOAD_DIR = Path(__file__).parent / "uploads"
UPLOAD_DIR.mkdir(exist_ok=True)

ARIZE_DASHBOARD_URL = os.getenv(
    "ARIZE_DASHBOARD_URL",
    "https://app.arize.com",
)
