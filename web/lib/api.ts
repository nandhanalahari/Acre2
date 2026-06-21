const BASE = process.env.NEXT_PUBLIC_ACRE_API ?? 'http://localhost:8000'
export const FARM_ID = process.env.NEXT_PUBLIC_ACRE_FARM ?? 'gill-tract-1'

export type ZoneColor = 'green' | 'amber' | 'red' | 'gray'

export type Zone = {
  zone_id: string
  crop_type: string | null
  map_x: number
  map_y: number
  map_w?: number
  map_h?: number
  splat_x?: number | null
  splat_y?: number | null
  splat_z?: number | null
  score: number | null
  factors: Record<string, number> | null
  color: ZoneColor
  top_issue?: string | null
  flagged?: boolean
}

export type FarmMap = {
  farm_id: string
  farm_name?: string
  farm_score: number | null
  zones: Zone[]
}

export type TreatmentRow = {
  zone_id: string
  class_name: string
  count: number
  max_conf: number
  urgent?: boolean
  treatment: {
    id: string
    pesticide_name: string | null
    organic_alternative: string | null
    application_notes: string | null
    source: string | null
    cost_per_application?: number | null
  } | null
}

export type Report = {
  id?: string
  period: string
  health_score: number | null
  ai_summary: string
  generated_at: string
  top_profit_zone?: string | null
  lowest_profit_zone?: string | null
  priority_zones?: string[]
  estimated_gain_if_treated?: number
} | null

export type ProfitZone = {
  zone_id: string
  crop_type: string
  expected_yield: number
  revenue: number
  costs: number
  profit: number
  rank_in_farm: number
}

export type ProfitData = {
  zones: ProfitZone[]
  top_zone: { zone_id: string; profit: number; crop_type: string } | null
  bottom_zone: { zone_id: string; profit: number; crop_type: string } | null
  estimated_gain_if_treated: number
  worst_zone_id: string | null
  price_sources?: Record<string, string>
}

export type SplatData = {
  farm_id: string
  provider: string
  embed_url: string | null
  markers: Array<{
    zone_id: string
    splat_x: number | null
    splat_y: number | null
    splat_z: number | null
    map_x: number
    map_y: number
    color: ZoneColor
    score: number | null
  }>
}

export type WeatherForecastDay = {
  date: string
  label: string
  high_c: number | null
  low_c: number | null
  precip_pct: number
  wind_mph: number
  condition: string
  spray_ok: boolean
  spray_note: string
}

export type WeatherData = {
  temperature_c: number | null
  humidity_pct: number | null
  precipitation_mm: number
  wind_mph?: number | null
  condition?: string
  description?: string
  location?: string
  source: string
  recorded_at: string | null
  spray_window: { status: string; reason: string }
  forecast?: WeatherForecastDay[]
  field_notes?: string[]
}

export type CropCatalogEntry = {
  slug: string
  name: string
  category: string
  days_to_maturity: number
  harvest_window_days: number
  season: string
}

export type HarvestZoneEntry = {
  zone_id: string
  crop_type: string
  crop_name: string
  crop_category: string
  acreage: number
  planted_at: string
  harvest_start: string
  harvest_end: string
  days_to_maturity: number
  days_left: number
  days_grown: number
  progress_pct: number
  harvest_window_days: number
  season: string
  status: 'ready' | 'overdue' | 'soon' | 'growing' | 'at_risk'
  health_score: number | null
  projected_yield: number
  projected_revenue: number
  yield_unit: string
  action: string
}

export type HarvestPlan = {
  farm_id: string
  farm_name: string
  generated_at: string
  dataset: string
  crop_count: number
  total_acreage: number
  total_projected_revenue: number
  summary: string
  zones: HarvestZoneEntry[]
  upcoming: HarvestZoneEntry[]
  at_risk: HarvestZoneEntry[]
}

export type HeatmapLayer = 'weeds' | 'disease' | 'pests' | 'humidity'

export type AerialMarker = {
  type: string
  class_name: string
  map_x: number
  map_y: number
  count: number
  confidence: number
  label: string
}

export type AerialView = {
  farm_id: string
  aerial_image_url: string | null
  analyzed_at: string | null
  model: string | null
  markers: AerialMarker[]
  heatmap: {
    cols: number
    rows: number
    layers: Record<HeatmapLayer, number[][]>
  } | null
  zone_factors: Array<{
    zone_id: string
    map_x: number
    map_y: number
    weed_pressure: number
    disease_pressure: number
    pest_pressure: number
    humidity_pressure?: number
  }>
  has_aerial: boolean
}

export type FarmProfile = {
  farm_id: string
  name: string
  location: string | null
  total_acres: number | null
  primary_crops: string[]
  onboarding_complete: boolean
  aerial_image_url: string | null
  notes: string | null
}

async function getJSON<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { cache: 'no-store' })
  if (!res.ok) throw new Error(`${path} -> ${res.status}`)
  return res.json()
}

export const api = {
  health: () => getJSON<{ status: string }>('/api/health'),

  farmMap: (farmId: string) => getJSON<FarmMap>(`/api/farms/${farmId}/map`),

  treatments: (farmId: string) =>
    getJSON<{ rows: TreatmentRow[] }>(`/api/farms/${farmId}/treatments`),

  profit: (farmId: string) => getJSON<ProfitData>(`/api/farms/${farmId}/profit`),

  splat: (farmId: string) => getJSON<SplatData>(`/api/farms/${farmId}/splat`),

  latestReport: (farmId: string) =>
    getJSON<{ report: Report }>(`/api/farms/${farmId}/report/latest`),

  generateReport: async (farmId: string) => {
    const res = await fetch(`${BASE}/api/farms/${farmId}/report`, { method: 'POST' })
    if (!res.ok) throw new Error(`generate report -> ${res.status}`)
    return res.json() as Promise<{ report: Report }>
  },

  weather: (farmId: string, refresh = false) =>
    getJSON<WeatherData>(`/api/farms/${farmId}/weather?refresh=${refresh}`),

  uploadPhoto: async (farmId: string, file: File, zoneId?: string) => {
    const form = new FormData()
    form.append('farm_id', farmId)
    form.append('image', file)
    if (zoneId) form.append('zone_id', zoneId)
    const res = await fetch(`${BASE}/api/photos`, { method: 'POST', body: form })
    if (!res.ok) throw new Error(`upload -> ${res.status}`)
    return res.json() as Promise<{ photo_ids: string[]; queued_for_analysis: boolean }>
  },

  ask: async (farmId: string, message: string) => {
    const res = await fetch(`${BASE}/api/farms/${farmId}/ask`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    })
    if (!res.ok) throw new Error(`ask -> ${res.status}`)
    return res.json() as Promise<{ answer: string }>
  },

  voice: async (farmId: string, text?: string) => {
    const res = await fetch(`${BASE}/api/farms/${farmId}/voice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    })
    if (!res.ok) throw new Error(`voice -> ${res.status}`)
    const ct = res.headers.get('content-type') ?? ''
    if (ct.includes('audio')) {
      const blob = await res.blob()
      return { audioUrl: URL.createObjectURL(blob), text: text ?? '' }
    }
    return res.json() as Promise<{ audio_url: null; text: string; mode: string }>
  },

  refreshPrices: (farmId: string) =>
    fetch(`${BASE}/api/farms/${farmId}/prices/refresh`, { method: 'POST' }).then((r) =>
      r.json(),
    ),

  arizeRecent: () =>
    getJSON<{ detections: unknown[]; dashboard_url: string }>('/api/arize/recent'),

  harvestPlan: (farmId: string) =>
    getJSON<HarvestPlan>(`/api/farms/${farmId}/harvest-plan`),

  cropCatalog: (search?: string, category?: string) => {
    const params = new URLSearchParams()
    if (search) params.set('search', search)
    if (category) params.set('category', category)
    const q = params.toString()
    return getJSON<{
      source: string
      total: number
      categories: string[]
      crops: CropCatalogEntry[]
    }>(`/api/crops/catalog${q ? `?${q}` : ''}`)
  },

  updateZoneCrop: async (farmId: string, zoneId: string, cropType: string, plantedAt?: string) => {
    const res = await fetch(`${BASE}/api/farms/${farmId}/zones/${zoneId}/crop`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ crop_type: cropType, planted_at: plantedAt }),
    })
    if (!res.ok) throw new Error(`update crop -> ${res.status}`)
    return res.json() as Promise<HarvestPlan>
  },

  farmProfile: (farmId: string) => getJSON<FarmProfile>(`/api/farms/${farmId}/profile`),

  completeOnboarding: async (farmId: string, body: {
    name: string
    location: string
    total_acres: number
    primary_crops: string[]
    zone_count: number
    notes?: string
  }) => {
    const res = await fetch(`${BASE}/api/farms/${farmId}/onboarding`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`onboarding -> ${res.status}`)
    return res.json() as Promise<FarmProfile>
  },

  aerialView: (farmId: string) => getJSON<AerialView>(`/api/farms/${farmId}/aerial`),

  uploadAerial: async (farmId: string, file: File) => {
    const form = new FormData()
    form.append('image', file)
    const res = await fetch(`${BASE}/api/farms/${farmId}/aerial/sync`, {
      method: 'POST',
      body: form,
    })
    if (!res.ok) throw new Error(`aerial upload -> ${res.status}`)
    return res.json() as Promise<AerialView>
  },
}
