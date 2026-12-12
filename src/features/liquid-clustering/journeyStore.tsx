import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { readJson, writeJson } from '../../state/persist'
import type { PersonalConcept, SavedAnswer } from './exploration'
import { addAnswer, addBranch, EMPTY_JOURNEY, parseJourney, recordEvidence, recordTrail, type Journey } from './progress'

const JOURNEY_KEY = 'reversetree.liquid-clustering.v1'

const JourneyContext = createContext<{
  journey: Journey
  record: (id: string, score: number) => void
  visit: (path: string[]) => void
  saveAnswer: (answer: SavedAnswer) => void
  saveBranch: (branch: PersonalConcept, revision: number) => boolean
  revision: number
  reset: () => void
} | null>(null)

export function LiquidJourneyProvider({ children }: { children: ReactNode }) {
  const [journey, setJourney] = useState(() => parseJourney(readJson(localStorage, JOURNEY_KEY)))
  const current = useRef(journey)
  const revision = useRef(0)
  const update = useCallback((change: (previous: Journey) => Journey, requireStorage = false) => {
    const next = change(current.current)
    if (next !== current.current) {
      if (!writeJson(localStorage, JOURNEY_KEY, next) && requireStorage) return current.current
      current.current = next
      setJourney(next)
    }
    return next
  }, [])

  const record = useCallback((id: string, score: number) => update((previous) => recordEvidence(previous, id, score)), [update])
  const visit = useCallback((path: string[]) => update((previous) => recordTrail(previous, path)), [update])
  const saveAnswer = useCallback((answer: SavedAnswer) => update((previous) => addAnswer(previous, answer)), [update])
  const saveBranch = useCallback((branch: PersonalConcept, startedAt: number) => {
    if (startedAt !== revision.current) return false
    return update((previous) => addBranch(previous, branch), true).branches.some(({ id }) => id === branch.id)
  }, [update])
  const reset = useCallback(() => {
    revision.current += 1
    update(() => EMPTY_JOURNEY)
  }, [update])

  return <JourneyContext.Provider value={{ journey, record, visit, saveAnswer, saveBranch, revision: revision.current, reset }}>
    {children}
  </JourneyContext.Provider>
}

export function useLiquidJourney() {
  const context = useContext(JourneyContext)
  if (!context) throw new Error('useLiquidJourney must be used inside LiquidJourneyProvider')
  return context
}
