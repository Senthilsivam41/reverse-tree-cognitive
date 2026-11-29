import { CASSANDRA } from '../topics/cassandra'
import { DAY, EMPTY_RECORD, applySkip, type PrimitiveRecord } from '../domain/mastery'
import {
  LEGACY_KEY,
  MASTERY_KEY,
  PROFILE_KEY,
  TOPICS_KEY,
  parseMastery,
  parseMeta,
  parseProfile,
  parseTopics,
  readJson,
  writeJson,
  type KeyValueStore,
  type Profile,
  type TopicMeta,
} from './persist'

export type Migrated = {
  profile: Profile
  meta: TopicMeta
  records: Record<string, PrimitiveRecord>
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function defined(source: Record<string, unknown>, keys: readonly string[]): Record<string, unknown> {
  const picked: Record<string, unknown> = {}
  for (const key of keys) if (source[key] !== undefined) picked[key] = source[key]
  return picked
}

export function migrateLegacy(raw: unknown, now: number): Migrated | null {
  if (!isObject(raw) || raw.version !== 1) return null
  const keyOf = new Map(CASSANDRA.nodes.map((node) => [node.id, node.primitiveKey]))
  const known = (value: unknown): string[] =>
    Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string' && keyOf.has(id)) : []

  const records: Record<string, PrimitiveRecord> = {}
  for (const id of known(raw.skipped)) records[keyOf.get(id)!] = applySkip(EMPTY_RECORD, now)
  for (const id of known(raw.mastered)) {
    records[keyOf.get(id)!] = {
      ...EMPTY_RECORD,
      read: 1,
      successes: 1,
      lastSuccessAt: now,
      dueAt: now + DAY,
      reuse: 1,
      updatedAt: now,
    }
  }

  const drafts = typeof raw.schemaDraft === 'string' ? { [CASSANDRA.nodes[0]!.id]: raw.schemaDraft } : {}
  return {
    profile: parseProfile(defined(raw, ['textScale', 'contrast', 'representation'])),
    meta: parseMeta({ ...defined(raw, ['entry', 'checklist', 'hints']), drafts, lastOpenedAt: now }),
    records,
  }
}

export function runLegacyMigration(storage: KeyValueStore, now: number = Date.now()): void {
  const raw = readJson(storage, LEGACY_KEY)
  if (raw === undefined) return
  const migrated = migrateLegacy(raw, now)
  if (migrated) {
    if (readJson(storage, PROFILE_KEY) === undefined) writeJson(storage, PROFILE_KEY, migrated.profile)

    const topics = parseTopics(readJson(storage, TOPICS_KEY))
    if (!topics.meta[CASSANDRA.id]) {
      writeJson(storage, TOPICS_KEY, { ...topics, meta: { ...topics.meta, [CASSANDRA.id]: migrated.meta } })
    }

    const mastery = parseMastery(readJson(storage, MASTERY_KEY))
    writeJson(storage, MASTERY_KEY, { ...mastery, records: { ...migrated.records, ...mastery.records } })
  }
  storage.removeItem(LEGACY_KEY)
}
