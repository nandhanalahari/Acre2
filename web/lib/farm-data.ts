/** Demo farm data — mirrors cloud API shape (map_x/map_y from ArUco zone markers). */

export type ZoneColor = 'green' | 'amber' | 'red' | 'gray'

export type FarmZone = {
  zone_id: string
  crop_type: string
  /** Normalized 0–1 center on schematic farm map */
  map_x: number
  map_y: number
  /** Zone footprint as fraction of map width/height */
  map_w: number
  map_h: number
  score: number | null
  color: ZoneColor
  flagged: boolean
  last_scan: string
  scan_count: number
  top_issue: string | null
  factors: {
    weeds: number
    disease: number
    pests: number
    humidity: number
  }
}

export type FarmSnapshot = {
  farm_id: string
  farm_name: string
  farm_score: number
  last_sync: string
  queued_scans: number
  zones: FarmZone[]
}

export type TreatmentRow = {
  zone_id: string
  class_name: string
  count: number
  max_conf: number
  pesticide_name: string
  organic_alternative: string
  urgent: boolean
}

export type FarmReport = {
  id: string
  period: string
  health_score: number
  ai_summary: string
  generated_at: string
  priority_zones: string[]
}

export const DEMO_FARM: FarmSnapshot = {
  farm_id: 'gill-tract-1',
  farm_name: 'Gill Tract Community Farm',
  farm_score: 72,
  last_sync: '2 min ago',
  queued_scans: 50,
  zones: [
    {
      zone_id: 'Z1',
      crop_type: 'tomato',
      map_x: 0.21,
      map_y: 0.29,
      map_w: 0.26,
      map_h: 0.34,
      score: 92,
      color: 'green',
      flagged: false,
      last_scan: '09:14',
      scan_count: 48,
      top_issue: null,
      factors: { weeds: 4, disease: 2, pests: 0, humidity: 2 },
    },
    {
      zone_id: 'Z2',
      crop_type: 'tomato',
      map_x: 0.50,
      map_y: 0.28,
      map_w: 0.24,
      map_h: 0.36,
      score: 46,
      color: 'red',
      flagged: true,
      last_scan: '09:22',
      scan_count: 51,
      top_issue: 'bindweed',
      factors: { weeds: 33, disease: 8, pests: 4, humidity: 9 },
    },
    {
      zone_id: 'Z3',
      crop_type: 'tomato',
      map_x: 0.79,
      map_y: 0.30,
      map_w: 0.26,
      map_h: 0.32,
      score: 71,
      color: 'amber',
      flagged: false,
      last_scan: '08:55',
      scan_count: 44,
      top_issue: 'early blight',
      factors: { weeds: 12, disease: 18, pests: 6, humidity: 5 },
    },
    {
      zone_id: 'Z4',
      crop_type: 'lettuce',
      map_x: 0.24,
      map_y: 0.67,
      map_w: 0.28,
      map_h: 0.3,
      score: 88,
      color: 'green',
      flagged: false,
      last_scan: '09:01',
      scan_count: 39,
      top_issue: null,
      factors: { weeds: 6, disease: 3, pests: 1, humidity: 2 },
    },
    {
      zone_id: 'Z5',
      crop_type: 'pepper',
      map_x: 0.54,
      map_y: 0.68,
      map_w: 0.24,
      map_h: 0.28,
      score: 63,
      color: 'amber',
      flagged: false,
      last_scan: '09:18',
      scan_count: 47,
      top_issue: 'aphids',
      factors: { weeds: 10, disease: 5, pests: 22, humidity: 8 },
    },
    {
      zone_id: 'Z6',
      crop_type: 'lettuce',
      map_x: 0.82,
      map_y: 0.66,
      map_w: 0.24,
      map_h: 0.32,
      score: 90,
      color: 'green',
      flagged: false,
      last_scan: '08:48',
      scan_count: 42,
      top_issue: null,
      factors: { weeds: 3, disease: 2, pests: 2, humidity: 3 },
    },
  ],
}

export const DEMO_TREATMENTS: TreatmentRow[] = [
  {
    zone_id: 'Z2',
    class_name: 'bindweed',
    count: 3,
    max_conf: 0.87,
    pesticide_name: 'Glyphosate (spot-treat)',
    organic_alternative: 'Repeated cultivation + mulch',
    urgent: true,
  },
  {
    zone_id: 'Z5',
    class_name: 'aphids',
    count: 5,
    max_conf: 0.79,
    pesticide_name: 'Insecticidal soap',
    organic_alternative: 'Neem oil spray',
    urgent: false,
  },
  {
    zone_id: 'Z3',
    class_name: 'early_blight',
    count: 2,
    max_conf: 0.74,
    pesticide_name: 'Copper fungicide',
    organic_alternative: 'Copper soap',
    urgent: false,
  },
]

export const DEMO_REPORT: FarmReport = {
  id: 'rpt-2026-06-21',
  period: 'Last 24 hours',
  health_score: 72,
  generated_at: '2026-06-21T09:30:00Z',
  priority_zones: ['Z2', 'Z5'],
  ai_summary:
    'Most of the farm looks healthy, but Zone 2 needs attention first — bindweed showed up in three scans today at high confidence. Zone 5 has early aphid pressure worth watching. Zones 1, 4, and 6 are green across weed, disease, and pest checks.',
}

export function scoreColor(score: number | null): ZoneColor {
  if (score == null) return 'gray'
  if (score >= 80) return 'green'
  if (score >= 50) return 'amber'
  return 'red'
}

export function colorStyles(color: ZoneColor) {
  switch (color) {
    case 'green':
      return {
        fill: 'rgba(34,197,94,0.28)',
        stroke: 'rgba(34,197,94,0.95)',
        badge: 'bg-ok text-forest-900',
        block: '#22c55e',
        blockDark: '#15803d',
      }
    case 'amber':
      return {
        fill: 'rgba(244,165,34,0.28)',
        stroke: 'rgba(244,165,34,0.95)',
        badge: 'bg-warn text-forest-900',
        block: '#f4a522',
        blockDark: '#c7861a',
      }
    case 'red':
      return {
        fill: 'rgba(240,82,82,0.32)',
        stroke: 'rgba(240,82,82,0.95)',
        badge: 'bg-alert text-white',
        block: '#f05252',
        blockDark: '#dc2626',
      }
    default:
      return {
        fill: 'rgba(148,163,184,0.2)',
        stroke: 'rgba(148,163,184,0.6)',
        badge: 'bg-paper-2 text-muted',
        block: '#94a3b8',
        blockDark: '#64748b',
      }
  }
}

export function aggregateFactors(zones: FarmZone[]) {
  const n = zones.length || 1
  return {
    weeds: Math.round(zones.reduce((s, z) => s + z.factors.weeds, 0) / n),
    disease: Math.round(zones.reduce((s, z) => s + z.factors.disease, 0) / n),
    pests: Math.round(zones.reduce((s, z) => s + z.factors.pests, 0) / n),
    humidity: Math.round(zones.reduce((s, z) => s + z.factors.humidity, 0) / n),
  }
}
