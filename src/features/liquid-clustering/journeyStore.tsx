import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { readJson, writeJson } from '../../state/persist'
import type { LiquidTopicId } from './curriculum'
import { EMPTY_JOURNEY, parseJourney, recordEvidence, recordTrail, type Journey } from './progress'

const JOURNEY_KEY = 'reversetree.liquid-clustering.v1'

const JourneyContext = createContext<{
  journey: Journey
  record: (id: string, score: number) => void
  visit: (path: LiquidTopicId[]) => void
  reset: () => void
} | null>(null)

export function LiquidJourneyProvider({ children }: { children: ReactNode }) {
  const [journey, setJourney] = useState(() => parseJourney(readJson(localStorage, JOURNEY_KEY)))
  const record = useCallback((id: string, score: number) => setJourney((previous) => recordEvidence(previous, id, score)), [])
  const visit = useCallback((path: LiquidTopicId[]) => setJourney((previous) => recordTrail(previous, path)), [])
  const reset = useCallback(() => setJourney(EMPTY_JOURNEY), [])

  useEffect(() => writeJson(localStorage, JOURNEY_KEY, journey), [journey])

  return <JourneyContext.Provider value={{ journey, record, visit, reset }}>{children}</JourneyContext.Provider>
}

export function useLiquidJourney() {
  const context = useContext(JourneyContext)
  if (!context) throw new Error('useLiquidJourney must be used inside LiquidJourneyProvider')
  return context
}
