import { describe, expect, it } from 'vitest'
import { isDone, isMastered } from '../domain/mastery'
import { migrateLegacy, runLegacyMigration } from './migrate'
import { LEGACY_KEY, MASTERY_KEY, PROFILE_KEY, TOPICS_KEY, parseMastery, parseProfile, parseTopics } from './persist'

const T0 = Date.UTC(2026, 0, 1)

const legacy = {
  version: 1,
  textScale: 'lg',
  contrast: 'high',
  representation: 'diagram',
  entry: 'diagnosed',
  skipped: ['lsm-storage'],
  mastered: ['consistent-hashing'],
  opened: ['gossip'],
  checklist: { gossip: [true, false, false] },
  hints: { gossip: 1 },
  schemaDraft: 'CREATE TABLE x (id int PRIMARY KEY);',
}

function memoryStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  }
}

describe('legacy migration', () => {
  it('maps node ids to primitive keys and keeps preferences', () => {
    const migrated = migrateLegacy(legacy, T0)!
    expect(migrated.profile).toMatchObject({ textScale: 'lg', contrast: 'high', representation: 'diagram' })
    expect(migrated.meta.entry).toBe('diagnosed')
    expect(migrated.meta.drafts.cassandra).toBe(legacy.schemaDraft)
    expect(isDone(migrated.records['lsm-tree']!)).toBe(true)
    expect(isMastered(migrated.records['consistent-hashing']!)).toBe(true)
    expect(migrated.records['gossip-protocol']).toBeUndefined()
  })

  it('rejects unknown versions', () => {
    expect(migrateLegacy({ version: 2 }, T0)).toBeNull()
    expect(migrateLegacy('nope', T0)).toBeNull()
  })

  it('writes the new keys once and removes the legacy key', () => {
    const storage = memoryStorage({ [LEGACY_KEY]: JSON.stringify(legacy) })
    runLegacyMigration(storage, T0)
    expect(storage.data.has(LEGACY_KEY)).toBe(false)
    expect(parseProfile(JSON.parse(storage.data.get(PROFILE_KEY)!)).contrast).toBe('high')
    expect(parseTopics(JSON.parse(storage.data.get(TOPICS_KEY)!)).meta['apache-cassandra']!.entry).toBe('diagnosed')
    expect(Object.keys(parseMastery(JSON.parse(storage.data.get(MASTERY_KEY)!)).records).sort()).toEqual([
      'consistent-hashing',
      'lsm-tree',
    ])
  })
})
