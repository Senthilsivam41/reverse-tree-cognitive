import { z } from 'zod'
import { AnalogySchema, TopicTreeSchema, type TopicTree } from '../../shared/topicSchema'
import type { PrimitiveRecord } from '../domain/mastery'

export const PROFILE_KEY = 'reversetree.profile.v1'
export const TOPICS_KEY = 'reversetree.topics.v1'
export const MASTERY_KEY = 'reversetree.primitives.v1'
export const LEGACY_KEY = 'reversetree.cassandra.v1'

export const MAX_KNOWN_TOPICS = 12

const TextScaleSchema = z.enum(['md', 'lg', 'xl'])
const ContrastSchema = z.enum(['standard', 'high'])
const RepresentationSchema = z.enum(['text', 'diagram', 'audio'])
const EntrySchema = z.enum(['new', 'diagnosed', 'skipped'])
export const PersonaSchema = z.enum(['developer', 'architect'])

const ProfileSchema = z.object({
  version: z.literal(1),
  knownTopics: z.array(z.string().trim().min(1).max(80)).max(MAX_KNOWN_TOPICS),
  textScale: TextScaleSchema,
  contrast: ContrastSchema,
  representation: RepresentationSchema,
  persona: PersonaSchema.nullable().catch(null),
  completedGoals: z.array(PersonaSchema).max(2).catch([]),
})

const TopicMetaSchema = z.object({
  entry: EntrySchema,
  checklist: z.record(z.string(), z.array(z.boolean())),
  hints: z.record(z.string(), z.number().int().min(0)),
  drafts: z.record(z.string(), z.string().max(8000)),
  notes: z.record(z.string(), z.string().max(4000)),
  analogies: z.record(z.string(), AnalogySchema),
  lastOpenedAt: z.number(),
})

const PrimitiveRecordSchema = z.object({
  read: z.union([z.literal(0), z.literal(1)]),
  skipped: z.boolean(),
  successes: z.number().int().min(0),
  lapses: z.number().int().min(0),
  lastSuccessAt: z.number().nullable(),
  dueAt: z.number().nullable(),
  reuse: z.number().min(0).max(1),
  updatedAt: z.number(),
})

export type TextScale = z.infer<typeof TextScaleSchema>
export type Contrast = z.infer<typeof ContrastSchema>
export type Representation = z.infer<typeof RepresentationSchema>
export type Persona = z.infer<typeof PersonaSchema>
export type Entry = z.infer<typeof EntrySchema>
export type Profile = z.infer<typeof ProfileSchema>
export type TopicMeta = z.infer<typeof TopicMetaSchema>

export type TopicsState = {
  version: 1
  generated: Record<string, TopicTree>
  meta: Record<string, TopicMeta>
}

export type MasteryState = {
  version: 1
  records: Record<string, PrimitiveRecord>
}

export const DEFAULT_PROFILE: Profile = {
  version: 1,
  knownTopics: [],
  textScale: 'md',
  contrast: 'standard',
  representation: 'text',
  persona: null,
  completedGoals: [],
}

export const EMPTY_META: TopicMeta = {
  entry: 'new',
  checklist: {},
  hints: {},
  drafts: {},
  notes: {},
  analogies: {},
  lastOpenedAt: 0,
}

export const EMPTY_TOPICS: TopicsState = { version: 1, generated: {}, meta: {} }
export const EMPTY_MASTERY: MasteryState = { version: 1, records: {} }

export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readJson(storage: KeyValueStore, key: string): unknown {
  try {
    const raw = storage.getItem(key)
    return raw === null ? undefined : (JSON.parse(raw) as unknown)
  } catch {
    return undefined
  }
}

export function writeJson(storage: KeyValueStore, key: string, value: unknown): boolean {
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // Quota and private-mode failures keep in-memory state for this session.
    return false
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function parseProfile(value: unknown): Profile {
  if (!isObject(value)) return DEFAULT_PROFILE
  const parsed = ProfileSchema.safeParse({ ...DEFAULT_PROFILE, ...value })
  return parsed.success ? parsed.data : DEFAULT_PROFILE
}

export function parseMeta(value: unknown): TopicMeta {
  if (!isObject(value)) return EMPTY_META
  const parsed = TopicMetaSchema.safeParse({ ...EMPTY_META, ...value })
  return parsed.success ? parsed.data : EMPTY_META
}

export function parseTopics(value: unknown): TopicsState {
  if (!isObject(value) || value.version !== 1) return EMPTY_TOPICS
  const generated: Record<string, TopicTree> = {}
  for (const tree of Object.values(isObject(value.generated) ? value.generated : {})) {
    const parsed = TopicTreeSchema.safeParse(tree)
    if (parsed.success && parsed.data.source === 'generated') generated[parsed.data.id] = parsed.data
  }
  const meta: Record<string, TopicMeta> = {}
  for (const [id, entry] of Object.entries(isObject(value.meta) ? value.meta : {})) meta[id] = parseMeta(entry)
  return { version: 1, generated, meta }
}

export function parseMastery(value: unknown): MasteryState {
  if (!isObject(value) || value.version !== 1) return EMPTY_MASTERY
  const records: Record<string, PrimitiveRecord> = {}
  for (const [key, record] of Object.entries(isObject(value.records) ? value.records : {})) {
    const parsed = PrimitiveRecordSchema.safeParse(record)
    if (parsed.success) records[key] = parsed.data
  }
  return { version: 1, records }
}
