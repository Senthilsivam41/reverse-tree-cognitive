import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  EMPTY_RECORD,
  applyRead,
  applyRecall,
  applyReuse,
  applySkip,
  type PrimitiveRecord,
} from '../domain/mastery'
import { EMPTY_MASTERY, MASTERY_KEY, parseMastery, readJson, writeJson, type MasteryState } from './persist'

const CLOCK_MS = 60_000

type MasteryActions = {
  markRead: (key: string) => void
  recordRecall: (key: string, correct: boolean) => void
  recordReuse: (key: string, score: number) => void
  skip: (keys: readonly string[]) => void
  resetMastery: () => void
}

export type MasteryApi = MasteryActions & {
  records: Readonly<Record<string, PrimitiveRecord>>
  now: number
}

const MasteryContext = createContext<MasteryApi | null>(null)

export function MasteryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MasteryState>(() => parseMastery(readJson(localStorage, MASTERY_KEY)))
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    writeJson(localStorage, MASTERY_KEY, state)
  }, [state])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), CLOCK_MS)
    return () => window.clearInterval(timer)
  }, [])

  const actions = useMemo<MasteryActions>(() => {
    const change = (key: string, apply: (record: PrimitiveRecord, at: number) => PrimitiveRecord) => {
      const at = Date.now()
      setNow(at)
      setState((current) => ({
        ...current,
        records: { ...current.records, [key]: apply(current.records[key] ?? EMPTY_RECORD, at) },
      }))
    }
    return {
      markRead: (key) => change(key, applyRead),
      recordRecall: (key, correct) => change(key, (record, at) => applyRecall(record, correct, at)),
      recordReuse: (key, score) => change(key, (record, at) => applyReuse(record, score, at)),
      skip: (keys) => {
        for (const key of keys) change(key, applySkip)
      },
      resetMastery: () => setState(EMPTY_MASTERY),
    }
  }, [])

  const api = useMemo<MasteryApi>(() => ({ ...actions, records: state.records, now }), [actions, state.records, now])

  return <MasteryContext.Provider value={api}>{children}</MasteryContext.Provider>
}

export function useMastery(): MasteryApi {
  const value = useContext(MasteryContext)
  if (!value) throw new Error('useMastery must be used inside MasteryProvider')
  return value
}
