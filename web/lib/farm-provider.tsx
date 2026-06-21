'use client'

import { createContext, useContext, type ReactNode } from 'react'
import { useFarmData, type FarmData } from '@/lib/use-farm-data'
import { FARM_ID } from '@/lib/api'

const FarmContext = createContext<FarmData | null>(null)

export function FarmProvider({ children }: { children: ReactNode }) {
  const data = useFarmData(FARM_ID)
  return <FarmContext.Provider value={data}>{children}</FarmContext.Provider>
}

export function useFarm(): FarmData {
  const ctx = useContext(FarmContext)
  if (!ctx) throw new Error('useFarm must be used within FarmProvider')
  return ctx
}
