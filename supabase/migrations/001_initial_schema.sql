-- Acre cloud platform schema (SQLite-compatible)

CREATE TABLE IF NOT EXISTS farms (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  location    TEXT,
  latitude    REAL,
  longitude   REAL
);

CREATE TABLE IF NOT EXISTS zones (
  id          TEXT PRIMARY KEY,
  farm_id     TEXT NOT NULL REFERENCES farms(id),
  marker_id   INTEGER,
  crop_type   TEXT,
  acreage     REAL DEFAULT 0.1,
  splat_x     REAL,
  splat_y     REAL,
  splat_z     REAL,
  map_x       REAL,
  map_y       REAL,
  map_w       REAL DEFAULT 0.2,
  map_h       REAL DEFAULT 0.3
);

CREATE TABLE IF NOT EXISTS photos (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  zone_id       TEXT REFERENCES zones(id),
  captured_at   TEXT,
  uploaded_at   TEXT DEFAULT (datetime('now')),
  image_url     TEXT,
  source        TEXT DEFAULT 'field_photo'
);

CREATE TABLE IF NOT EXISTS treatments (
  id                  TEXT PRIMARY KEY,
  class_name          TEXT NOT NULL,
  pesticide_name      TEXT,
  organic_alternative TEXT,
  application_notes   TEXT,
  cost_per_application REAL DEFAULT 25.0,
  source              TEXT DEFAULT 'UC IPM'
);

CREATE TABLE IF NOT EXISTS detections (
  id            TEXT PRIMARY KEY,
  photo_id      TEXT REFERENCES photos(id),
  zone_id       TEXT REFERENCES zones(id),
  type          TEXT,
  class_name    TEXT NOT NULL,
  confidence    REAL NOT NULL,
  bbox          TEXT,
  treatment_id  TEXT REFERENCES treatments(id),
  detected_at   TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS weather_readings (
  id                TEXT PRIMARY KEY,
  farm_id           TEXT NOT NULL REFERENCES farms(id),
  recorded_at       TEXT,
  temperature_c     REAL,
  humidity_pct      REAL,
  precipitation_mm  REAL,
  source            TEXT DEFAULT 'open-meteo'
);

CREATE TABLE IF NOT EXISTS crop_economics (
  id                       TEXT PRIMARY KEY,
  crop_type                TEXT NOT NULL,
  baseline_yield_per_acre  REAL NOT NULL,
  unit                     TEXT DEFAULT 'lb',
  market_price_per_unit    REAL NOT NULL,
  input_cost_per_acre      REAL NOT NULL,
  price_source             TEXT DEFAULT 'USDA NASS',
  updated_at               TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS farm_health_scores (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  zone_id       TEXT REFERENCES zones(id),
  computed_at   TEXT DEFAULT (datetime('now')),
  score         REAL NOT NULL,
  factors       TEXT
);

CREATE TABLE IF NOT EXISTS zone_profit (
  id              TEXT PRIMARY KEY,
  zone_id         TEXT NOT NULL REFERENCES zones(id),
  computed_at     TEXT DEFAULT (datetime('now')),
  expected_yield  REAL,
  revenue         REAL,
  costs           REAL,
  profit          REAL,
  rank_in_farm    INTEGER
);

CREATE TABLE IF NOT EXISTS reports (
  id                  TEXT PRIMARY KEY,
  farm_id             TEXT NOT NULL REFERENCES farms(id),
  period              TEXT DEFAULT 'daily',
  period_start        TEXT,
  period_end          TEXT,
  health_score        REAL,
  top_profit_zone     TEXT,
  lowest_profit_zone  TEXT,
  ai_summary          TEXT,
  generated_at        TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS splat_scenes (
  id            TEXT PRIMARY KEY,
  farm_id       TEXT NOT NULL REFERENCES farms(id),
  provider      TEXT DEFAULT 'luma',
  embed_url     TEXT,
  captured_at   TEXT DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_zones_farm ON zones(farm_id);
CREATE INDEX IF NOT EXISTS idx_detections_zone ON detections(zone_id);
CREATE INDEX IF NOT EXISTS idx_health_farm ON farm_health_scores(farm_id);
CREATE INDEX IF NOT EXISTS idx_profit_zone ON zone_profit(zone_id);
