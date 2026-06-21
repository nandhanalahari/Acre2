'use client'

import { useCallback, useEffect, useState } from 'react'
import {
  api,
  FARM_ID,
  type FarmMap,
  type ProfitData,
  type Report,
  type SplatData,
  type TreatmentRow,
  type WeatherData,
} from '@/lib/api'
import { DEMO_FARM, DEMO_REPORT, DEMO_TREATMENTS, type FarmSnapshot } from '@/lib/farm-data'

export type FarmData = {
  map: FarmMap
  profit: ProfitData
  report: Report
  treatments: TreatmentRow[]
  splat: SplatData
  weather: WeatherData | null
  loading: boolean
  error: string | null
  usingMock: boolean
  refresh: () => Promise<void>
}

function mapToSnapshot(map: FarmMap): FarmSnapshot {
  return {
    farm_id: map.farm_id,
    farm_name: map.farm_name ?? 'Gill Tract Community Farm',
    farm_score: map.farm_score ?? 72,
    last_sync: 'live',
    queued_scans: 0,
    zones: map.zones.map((z) => ({
      zone_id: z.zone_id,
      crop_type: z.crop_type ?? 'tomato',
      map_x: z.map_x,
      map_y: z.map_y,
      map_w: z.map_w ?? 0.2,
      map_h: z.map_h ?? 0.3,
      score: z.score,
      color: z.color,
      flagged: z.flagged ?? false,
      last_scan: '—',
      scan_count: 0,
      top_issue: z.top_issue ?? null,
      factors: {
        weeds: z.factors?.weeds ?? 0,
        disease: z.factors?.disease ?? 0,
        pests: z.factors?.pests ?? 0,
        humidity: z.factors?.humidity ?? 0,
      },
    })),
  }
}

export function useFarmData(farmId = FARM_ID): FarmData {
  const [map, setMap] = useState<FarmMap | null>(null)
  const [profit, setProfit] = useState<ProfitData | null>(null)
  const [report, setReport] = useState<Report>(null)
  const [treatments, setTreatments] = useState<TreatmentRow[]>([])
  const [splat, setSplat] = useState<SplatData | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [usingMock, setUsingMock] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [mapRes, profitRes, reportRes, treatRes, splatRes, weatherRes] =
        await Promise.all([
          api.farmMap(farmId),
          api.profit(farmId),
          api.latestReport(farmId),
          api.treatments(farmId),
          api.splat(farmId),
          api.weather(farmId).catch(() => null),
        ])
      setMap(mapRes)
      setProfit(profitRes)
      setReport(reportRes.report)
      setTreatments(treatRes.rows)
      setSplat(splatRes)
      setWeather(weatherRes)
      setUsingMock(false)
    } catch (e) {
      setUsingMock(true)
      setMap({
        farm_id: DEMO_FARM.farm_id,
        farm_name: DEMO_FARM.farm_name,
        farm_score: DEMO_FARM.farm_score,
        zones: DEMO_FARM.zones.map((z) => ({
          zone_id: z.zone_id,
          crop_type: z.crop_type,
          map_x: z.map_x,
          map_y: z.map_y,
          map_w: z.map_w,
          map_h: z.map_h,
          score: z.score,
          factors: z.factors,
          color: z.color,
          top_issue: z.top_issue,
          flagged: z.flagged,
        })),
      })
      setProfit({
        zones: [],
        top_zone: null,
        bottom_zone: null,
        estimated_gain_if_treated: 840,
        worst_zone_id: 'Z2',
      })
      setReport(DEMO_REPORT)
      setTreatments(
        DEMO_TREATMENTS.map((t) => ({
          zone_id: t.zone_id,
          class_name: t.class_name,
          count: t.count,
          max_conf: t.max_conf,
          urgent: t.urgent,
          treatment: {
            id: t.zone_id,
            pesticide_name: t.pesticide_name,
            organic_alternative: t.organic_alternative,
            application_notes: null,
            source: 'UC IPM',
          },
        })),
      )
      setSplat({
        farm_id: farmId,
        provider: 'fallback',
        embed_url: null,
        markers: DEMO_FARM.zones.map((z) => ({
          zone_id: z.zone_id,
          splat_x: null,
          splat_y: null,
          splat_z: null,
          map_x: z.map_x,
          map_y: z.map_y,
          color: z.color,
          score: z.score,
        })),
      })
      setError(e instanceof Error ? e.message : 'API unavailable')
    } finally {
      setLoading(false)
    }
  }, [farmId])

  useEffect(() => {
    refresh()
  }, [refresh])

  const snapshot = map ? mapToSnapshot(map) : mapToSnapshot({
    farm_id: DEMO_FARM.farm_id,
    farm_name: DEMO_FARM.farm_name,
    farm_score: DEMO_FARM.farm_score,
    zones: DEMO_FARM.zones.map((z) => ({
      zone_id: z.zone_id,
      crop_type: z.crop_type,
      map_x: z.map_x,
      map_y: z.map_y,
      score: z.score,
      factors: z.factors,
      color: z.color,
    })),
  })

  return {
    map: map ?? snapshot as unknown as FarmMap,
    profit: profit ?? {
      zones: [],
      top_zone: null,
      bottom_zone: null,
      estimated_gain_if_treated: 840,
      worst_zone_id: 'Z2',
    },
    report,
    treatments,
    splat: splat ?? {
      farm_id: farmId,
      provider: 'fallback',
      embed_url: null,
      markers: [],
    },
    weather,
    loading,
    error,
    usingMock,
    refresh,
  }
}

export { mapToSnapshot }
