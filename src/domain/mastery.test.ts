import { describe, expect, it } from 'vitest'
import {
  DAY,
  EMPTY_RECORD,
  applyRead,
  applyRecall,
  applyReuse,
  applySkip,
  isDone,
  isDue,
  isMastered,
  recallStrength,
  understandingOf,
} from './mastery'

const T0 = Date.UTC(2026, 0, 1)

describe('mastery', () => {
  it('schedules recall at 1, 3, and 7 days as successes build', () => {
    const read = applyRead(EMPTY_RECORD, T0)
    expect(isDue(read, T0)).toBe(true)
    expect(recallStrength(read, T0)).toBe(0)

    const first = applyRecall(read, true, T0)
    expect(first.dueAt).toBe(T0 + DAY)
    expect(recallStrength(first, T0)).toBeCloseTo(0.4)

    const second = applyRecall(first, true, T0 + DAY)
    expect(second.dueAt).toBe(T0 + DAY + 3 * DAY)
    const third = applyRecall(second, true, T0 + 4 * DAY)
    expect(third.dueAt).toBe(T0 + 11 * DAY)
    expect(recallStrength(third, T0 + 4 * DAY)).toBeCloseTo(0.8)
  })

  it('decays strength only after the review is overdue', () => {
    const recalled = applyRecall(applyRead(EMPTY_RECORD, T0), true, T0)
    expect(recallStrength(recalled, T0 + DAY)).toBeCloseTo(0.4)
    expect(recallStrength(recalled, T0 + 2 * DAY)).toBeCloseTo(0.4 * Math.exp(-1))
  })

  it('keeps a node done after a failed recall but brings the review back now', () => {
    const recalled = applyRecall(applyRead(EMPTY_RECORD, T0), true, T0)
    const failed = applyRecall(recalled, false, T0 + 2 * DAY)
    expect(failed.successes).toBe(0)
    expect(failed.lapses).toBe(1)
    expect(failed.dueAt).toBe(T0 + 2 * DAY)
    expect(isDone(failed)).toBe(true)
    expect(isDue(failed, T0 + 2 * DAY)).toBe(true)
  })

  it('treats a diagnostic skip as done and schedules a confirming recall', () => {
    const skipped = applySkip(EMPTY_RECORD, T0)
    expect(isDone(skipped)).toBe(true)
    expect(isDue(skipped, T0)).toBe(true)
    expect(isMastered(skipped)).toBe(false)
  })

  it('keeps the best reuse score and requires 0.7 for mastery', () => {
    const recalled = applyRecall(applyRead(EMPTY_RECORD, T0), true, T0)
    const weak = applyReuse(recalled, 0.5, T0)
    expect(isMastered(weak)).toBe(false)
    const strong = applyReuse(weak, 0.9, T0)
    expect(applyReuse(strong, 0.2, T0).reuse).toBe(0.9)
    expect(isMastered(strong)).toBe(true)
    expect(understandingOf(strong, T0).total).toBeCloseTo((1 + 0.4 + 0.9) / 3)
  })
})
