/**
 * Gaussian field model for farm zones and individual plants.
 * Each splat is a 2D Gaussian; summed splats produce heatmaps and 3D terrain.
 */

import { colorStyles, type FarmSnapshot, type FarmZone, type ZoneColor } from './farm-data'

export type GaussianSplat = {
  id: string
  zone_id: string
  crop_type: string
  /** Normalized field coordinates 0–1 */
  x: number
  y: number
  /** Gaussian spread (field fraction) */
  sigma: number
  /** Peak elevation 0–1 for 3D terrain */
  height: number
  /** Blend weight */
  weight: number
  color: ZoneColor
  /** True for zone-center anchor splats */
  is_zone: boolean
}

export type FieldSample = {
  height: number
  stress: number
  dominant_zone: string | null
}

export type HeightGrid = {
  cols: number
  rows: number
  /** Row-major height values 0–1 */
  heights: Float32Array
  /** Row-major dominant zone id or empty string */
  zones: string[]
}

const CROP_LAYOUT: Record<
  string,
  { rows: number; cols: number; sigma: number; jitter: number }
> = {
  tomato: { rows: 3, cols: 5, sigma: 0.016, jitter: 0.012 },
  lettuce: { rows: 4, cols: 6, sigma: 0.019, jitter: 0.01 },
  pepper: { rows: 3, cols: 4, sigma: 0.017, jitter: 0.011 },
  default: { rows: 3, cols: 4, sigma: 0.017, jitter: 0.011 },
}

/** Deterministic pseudo-random in [0, 1) from a string seed. */
function hash01(seed: string): number {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0) / 4294967296
}

function zoneBounds(zone: FarmZone) {
  const left = zone.map_x - zone.map_w / 2
  const top = zone.map_y - zone.map_h / 2
  return { left, top, w: zone.map_w, h: zone.map_h }
}

function scoreToHeight(score: number | null): number {
  if (score == null) return 0.15
  return 0.12 + (score / 100) * 0.88
}

function stressFromZone(zone: FarmZone): number {
  const f = zone.factors
  return Math.min(1, (f.weeds + f.disease + f.pests + f.humidity) / 100)
}

/** Zone anchor splat — wide, sets the basin shape for each ArUco bed. */
function zoneAnchorSplat(zone: FarmZone): GaussianSplat {
  const stress = stressFromZone(zone)
  return {
    id: `${zone.zone_id}-anchor`,
    zone_id: zone.zone_id,
    crop_type: zone.crop_type,
    x: zone.map_x,
    y: zone.map_y,
    sigma: Math.max(zone.map_w, zone.map_h) * 0.42,
    height: scoreToHeight(zone.score) * (1 - stress * 0.35),
    weight: 0.55,
    color: zone.color,
    is_zone: true,
  }
}

/** Per-plant splats laid out in rows inside each zone footprint. */
function plantSplatsInZone(zone: FarmZone): GaussianSplat[] {
  const layout = CROP_LAYOUT[zone.crop_type] ?? CROP_LAYOUT.default
  const { left, top, w, h } = zoneBounds(zone)
  const splats: GaussianSplat[] = []
  const baseHeight = scoreToHeight(zone.score)
  const stress = stressFromZone(zone)

  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const seed = `${zone.zone_id}-${r}-${c}`
      const jx = (hash01(seed + 'x') - 0.5) * layout.jitter
      const jy = (hash01(seed + 'y') - 0.5) * layout.jitter
      const fx = (c + 0.5) / layout.cols
      const fy = (r + 0.5) / layout.rows
      const plantStress = stress + (hash01(seed + 's') - 0.5) * 0.12

      splats.push({
        id: `${zone.zone_id}-p${r}${c}`,
        zone_id: zone.zone_id,
        crop_type: zone.crop_type,
        x: left + fx * w + jx,
        y: top + fy * h + jy,
        sigma: layout.sigma,
        height: baseHeight * (1 - plantStress * 0.4),
        weight: 1,
        color: zone.color,
        is_zone: false,
      })
    }
  }

  return splats
}

export function buildGaussianField(farm: FarmSnapshot): GaussianSplat[] {
  const splats: GaussianSplat[] = []
  for (const zone of farm.zones) {
    splats.push(zoneAnchorSplat(zone))
    splats.push(...plantSplatsInZone(zone))
  }
  return splats
}

export function gaussianKernel(dx: number, dy: number, sigma: number): number {
  if (sigma <= 0) return 0
  return Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma))
}

export function splatsForZone(splats: GaussianSplat[], zoneId: string): GaussianSplat[] {
  return splats.filter((s) => s.zone_id === zoneId)
}

export function sampleField(splats: GaussianSplat[], x: number, y: number): FieldSample {
  let height = 0
  let stressAcc = 0
  let weightSum = 0
  let bestW = 0
  let dominant_zone: string | null = null

  for (const s of splats) {
    const w = s.weight * gaussianKernel(x - s.x, y - s.y, s.sigma)
    if (w <= 0) continue
    height += s.height * w
    stressAcc += (1 - s.height) * w
    weightSum += w
    if (w > bestW) {
      bestW = w
      dominant_zone = s.zone_id
    }
  }

  if (weightSum <= 0) {
    return { height: 0, stress: 0, dominant_zone: null }
  }

  return {
    height: Math.min(1, height / weightSum),
    stress: Math.min(1, stressAcc / weightSum),
    dominant_zone,
  }
}

export function buildHeightGrid(
  splats: GaussianSplat[],
  cols: number,
  rows: number,
): HeightGrid {
  const heights = new Float32Array(cols * rows)
  const zones: string[] = new Array(cols * rows)

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) / cols
      const y = (row + 0.5) / rows
      const sample = sampleField(splats, x, y)
      const i = row * cols + col
      heights[i] = sample.height
      zones[i] = sample.dominant_zone ?? ''
    }
  }

  return { cols, rows, heights, zones }
}

export function splatFillColor(color: ZoneColor, alpha: number): string {
  const s = colorStyles(color)
  const hex = s.block
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

export function heightToTerrainColor(h: number): string {
  if (h >= 0.8) return '#22c55e'
  if (h >= 0.55) return '#84cc16'
  if (h >= 0.4) return '#f4a522'
  if (h >= 0.25) return '#f97316'
  return '#ef4444'
}

export function findNearestPlant(
  splats: GaussianSplat[],
  x: number,
  y: number,
  maxDist = 0.06,
): GaussianSplat | null {
  let best: GaussianSplat | null = null
  let bestD = maxDist

  for (const s of splats) {
    if (s.is_zone) continue
    const d = Math.hypot(s.x - x, s.y - y)
    if (d < bestD) {
      bestD = d
      best = s
    }
  }
  return best
}

export function fieldStats(splats: GaussianSplat[]) {
  const plants = splats.filter((s) => !s.is_zone)
  const zones = new Set(splats.map((s) => s.zone_id))
  return {
    plant_count: plants.length,
    zone_count: zones.size,
    splat_count: splats.length,
  }
}
