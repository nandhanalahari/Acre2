# Acre

Cloud farm intelligence platform — Gaussian splat digital twin, AI health diagnostics, and profitability layer.

**Demo farm:** UC Gill Tract Community Farm (Berkeley/Albany, CA)

## Quick start

### Backend (FastAPI :8000)

```bash
cd Acre2
python3 -m venv .venv
source .venv/bin/activate
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env   # add API keys

PYTHONPATH=. uvicorn backend.main:app --reload --port 8000
```

Uses SQLite at `backend/acre.db` by default (seeded with Gill Tract demo data). Set `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` for Postgres.

### Frontend (Next.js :3000)

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

Open [http://localhost:3000/app](http://localhost:3000/app) for the command center.

## API keys

Configured in `backend/.env` (gitignored) and `web/.env.local`. Check status:

```bash
curl http://localhost:8000/api/health
```

### Already configured

- Deepgram, Arize API key, Browserbase API key
- Supabase project URL (`fgrxryqrbgrcoleaxszt`)
- Redis password (needs `REDIS_HOST` from Redis Cloud dashboard)

### Still add manually

| Key | Where |
|-----|-------|
| `GEMINI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) |
| `SUPABASE_SERVICE_ROLE_KEY` | [Supabase API settings](https://supabase.com/dashboard/project/fgrxryqrbgrcoleaxszt/settings/api) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page → anon key → `web/.env.local` |
| `REDIS_HOST` | Redis Cloud → public endpoint hostname |

Apply Postgres schema: run `supabase/migrations/001_postgres_schema.sql` in Supabase SQL editor.

| Service | Env var |
|---------|---------|
| Gemini | `GEMINI_API_KEY` |
| Redis | `REDIS_HOST` + `REDIS_PASSWORD` or `REDIS_URL` |
| Deepgram | `DEEPGRAM_API_KEY` |
| Arize | `ARIZE_API_KEY`, `ARIZE_SPACE_KEY` (optional) |
| Browserbase | `BROWSERBASE_API_KEY` |
| Supabase | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` |

## Architecture

- **Backend:** FastAPI + SQLite/Supabase, Gemini vision + summaries, profit engine, Redis RAG, Deepgram TTS
- **Frontend:** Next.js 16, command center with splat viewer, profit strip, Ask Acre chat, photo upload
