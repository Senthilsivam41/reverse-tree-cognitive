export const DAY = 86_400_000
export const INTERVAL_DAYS = [1, 3, 7, 14, 30] as const
export const REUSE_PASS = 0.7

const STRENGTH_BY_SUCCESSES = [0, 0.4, 0.6, 0.8, 1] as const

export type PrimitiveRecord = {
  read: 0 | 1
  skipped: boolean
  successes: number
  lapses: number
  lastSuccessAt: number | null
  dueAt: number | null
  reuse: number
  updatedAt: number
}

export type Understanding = {
  read: number
  revise: number
  reuse: number
  total: number
}

export const EMPTY_RECORD: PrimitiveRecord = {
  read: 0,
  skipped: false,
  successes: 0,
  lapses: 0,
  lastSuccessAt: null,
  dueAt: null,
  reuse: 0,
  updatedAt: 0,
}

export function intervalDays(successes: number): number {
  if (successes <= 0) return 0
  return INTERVAL_DAYS[Math.min(successes - 1, INTERVAL_DAYS.length - 1)]!
}

export function recallStrength(record: PrimitiveRecord, now: number): number {
  const base = STRENGTH_BY_SUCCESSES[Math.min(record.successes, STRENGTH_BY_SUCCESSES.length - 1)]!
  if (base === 0 || record.dueAt === null || now <= record.dueAt) return base
  const stability = intervalDays(record.successes) * DAY
  return base * Math.exp(-(now - record.dueAt) / stability)
}

export function understandingOf(record: PrimitiveRecord, now: number): Understanding {
  const read = record.read
  const revise = recallStrength(record, now)
  const reuse = Math.max(0, Math.min(1, record.reuse))
  return { read, revise, reuse, total: (read + revise + reuse) / 3 }
}

export function isDone(record: PrimitiveRecord): boolean {
  return record.skipped || (record.read === 1 && record.lastSuccessAt !== null)
}

export function isMastered(record: PrimitiveRecord): boolean {
  return record.read === 1 && record.lastSuccessAt !== null && record.reuse >= REUSE_PASS
}

export function isDue(record: PrimitiveRecord, now: number): boolean {
  return record.read === 1 && record.dueAt !== null && record.dueAt <= now
}

export function applyRead(record: PrimitiveRecord, now: number): PrimitiveRecord {
  return { ...record, read: 1, dueAt: record.dueAt ?? now, updatedAt: now }
}

export function applySkip(record: PrimitiveRecord, now: number): PrimitiveRecord {
  return { ...record, read: 1, skipped: true, dueAt: record.dueAt ?? now, updatedAt: now }
}

export function applyRecall(record: PrimitiveRecord, correct: boolean, now: number): PrimitiveRecord {
  if (!correct) {
    return {
      ...record,
      lapses: record.lapses + 1,
      successes: Math.max(0, record.successes - 1),
      dueAt: now,
      updatedAt: now,
    }
  }
  const successes = record.successes + 1
  return {
    ...record,
    read: 1,
    successes,
    lastSuccessAt: now,
    dueAt: now + intervalDays(successes) * DAY,
    updatedAt: now,
  }
}

export function applyReuse(record: PrimitiveRecord, score: number, now: number): PrimitiveRecord {
  const clamped = Math.max(0, Math.min(1, score))
  return { ...record, reuse: Math.max(record.reuse, clamped), updatedAt: now }
}

export function recordFor(records: Readonly<Record<string, PrimitiveRecord>>, key: string): PrimitiveRecord {
  return records[key] ?? EMPTY_RECORD
}

export function dueLabel(record: PrimitiveRecord, now: number): string {
  if (record.read === 0 || record.dueAt === null) return 'Not scheduled'
  if (record.dueAt <= now) return 'Due now'
  const days = Math.ceil((record.dueAt - now) / DAY)
  return days === 1 ? 'Due tomorrow' : `Due in ${days} days`
}
