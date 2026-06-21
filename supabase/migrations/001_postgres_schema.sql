-- Acre cloud platform schema (Postgres / Supabase)

CREATE TABLE IF NOT EXISTS farms (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  location    TEXT,
  latitude    DOUBLE PRECISION,
  longitude   DOUBLE PRECISION
);

CREATE TABLE IF NOT EXISTS zones (
  id          TEXT PRIMARY KEY,
  farm_id     TEXT NOT NULL REFERENCES farms(id),
  marker_id   INTEGER,
  crop_type   TEXT,
  acreage     DOUBLE PRECISION DEFAULT 0.1,
  splat_x     DOUBLE PRECISION,
  splat_y     DOUBLE PRECISION,
  splat_z     DOUBLE PRECISION,
  map_x       DOUBLE PRECISION,
  map_y       DOUBLE PRECISION,
  map_w       DOUBLE PRECISION DEFAULT 0.2,
  map_h       DOUBLE PRECISION DEFAULT 0.3
);

CREATE TABLE IF NOT EXISTS photos (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  zone_id       TEXT REFERENCES zones(id),
  captured_at   TIMESTAMPTZ,
  uploaded_at   TIMESTAMPTZ DEFAULT now(),
  image_url     TEXT,
  source        TEXT DEFAULT 'field_photo'
);

CREATE TABLE IF NOT EXISTS treatments (
  id                  TEXT PRIMARY KEY,
  class_name          TEXT NOT NULL,
  pesticide_name      TEXT,
  organic_alternative TEXT,
  application_notes   TEXT,
  cost_per_application DOUBLE PRECISION DEFAULT 25.0,
  source              TEXT DEFAULT 'UC IPM'
);

CREATE TABLE IF NOT EXISTS detections (
  id            TEXT PRIMARY KEY,
  photo_id      TEXT REFERENCES photos(id),
  zone_id       TEXT REFERENCES zones(id),
  type          TEXT CHECK(type IN ('weed','disease','pest')),
  class_name    TEXT NOT NULL,
  confidence    DOUBLE PRECISION NOT NULL,
  bbox          JSONB,
  treatment_id  TEXT REFERENCES treatments(id),
  detected_at   TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS weather_readings (
  id                TEXT PRIMARY KEY,
  farm_id           TEXT NOT NULL REFERENCES farms(id),
  recorded_at       TIMESTAMPTZ,
  temperature_c     DOUBLE PRECISION,
  humidity_pct      DOUBLE PRECISION,
  precipitation_mm  DOUBLE PRECISION,
  source            TEXT DEFAULT 'open-meteo'
);

CREATE TABLE IF NOT EXISTS crop_economics (
  id                       TEXT PRIMARY KEY,
  crop_type                TEXT NOT NULL,
  baseline_yield_per_acre  DOUBLE PRECISION NOT NULL,
  unit                     TEXT DEFAULT 'lb',
  market_price_per_unit    DOUBLE PRECISION NOT NULL,
  input_cost_per_acre      DOUBLE PRECISION NOT NULL,
  price_source             TEXT DEFAULT 'USDA NASS',
  updated_at               TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS farm_health_scores (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  zone_id       TEXT REFERENCES zones(id),
  computed_at   TIMESTAMPTZ DEFAULT now(),
  score         DOUBLE PRECISION NOT NULL,
  factors       JSONB
);

CREATE TABLE IF NOT EXISTS zone_profit (
  id              TEXT PRIMARY KEY,
  zone_id         TEXT NOT NULL REFERENCES zones(id),
  computed_at     TIMESTAMPTZ DEFAULT now(),
  expected_yield  DOUBLE PRECISION,
  revenue         DOUBLE PRECISION,
  costs           DOUBLE PRECISION,
  profit          DOUBLE PRECISION,
  rank_in_farm    INTEGER
);

CREATE TABLE IF NOT EXISTS reports (
  id                  TEXT PRIMARY KEY,
  farm_id             TEXT NOT NULL REFERENCES farms(id),
  period              TEXT DEFAULT 'daily',
  period_start        TIMESTAMPTZ,
  period_end          TIMESTAMPTZ,
  health_score        DOUBLE PRECISION,
  top_profit_zone     TEXT,
  lowest_profit_zone  TEXT,
  ai_summary          TEXT,
  generated_at        TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS splat_scenes (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  provider      TEXT DEFAULT 'luma',
  embed_url     TEXT,
  captured_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_zones_farm ON zones(farm_id);
CREATE INDEX IF NOT EXISTS idx_detections_zone ON detections(zone_id);
CREATE INDEX IF NOT EXISTS idx_health_farm ON farm_health_scores(farm_id);
CREATE INDEX IF NOT EXISTS idx_profit_zone ON zone_profit(zone_id);
