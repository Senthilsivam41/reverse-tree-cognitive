import { describe, expect, it } from 'vitest'
import {
  LESSON_KEY,
  NODE_E,
  STARTING_NODES,
  copiesRemainingAfterCrash,
  remapPercent,
  replicaSet,
  uniformKeys,
} from './hashRing'

const sample = uniformKeys(100)

describe('hash ring', () => {
  it('walks clockwise from key_42 through B, C, and D', () => {
    expect(replicaSet(LESSON_KEY.token, STARTING_NODES, 3).map((node) => node.id)).toEqual(['B', 'C', 'D'])
  })

  it('keeps C and D after B crashes, before repair', () => {
    expect(copiesRemainingAfterCrash(LESSON_KEY.token, STARTING_NODES, 3, 'B')).toEqual(['C', 'D'])
  })

  it('moves about 12% of keys when Node E joins, and far more under modulo', () => {
    const withE = [...STARTING_NODES, NODE_E]
    expect(remapPercent(STARTING_NODES, withE, sample, 'consistent')).toBe(12)
    expect(remapPercent(STARTING_NODES, withE, sample, 'naive')).toBeGreaterThan(70)
  })
})
