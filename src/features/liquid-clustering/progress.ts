import { LIQUID_TOPICS, liquidTopic, type LiquidTopic, type LiquidTopicId } from './curriculum'
import {
  MAX_ANSWERS, MAX_BRANCHES, PersonalConceptSchema, SavedAnswerSchema,
  personalId, resolveDirection, type PersonalConcept, type SavedAnswer,
} from './exploration'
import { FILE_LABS } from './fileSkipping'

export const STAGE_WEIGHTS = { read: 30, recall: 30, reuse: 40 } as const
export type Stage = keyof typeof STAGE_WEIGHTS
export const MILESTONES = [25, 50, 75, 100] as const

export const activityId = (topic: string, stage: Stage, key: string | number = 0) => `${topic}/${stage}/${key}`

export const activities = LIQUID_TOPICS.flatMap((topic) => [
  { topic: topic.id, stage: 'read' as const, id: activityId(topic.id, 'read'), max: 1 },
  ...topic.recall.map((_, index) => ({ topic: topic.id, stage: 'recall' as const, id: activityId(topic.id, 'recall', index), max: 1 })),
  ...topic.reuse.map((_, index) => ({ topic: topic.id, stage: 'reuse' as const, id: activityId(topic.id, 'reuse', index), max: 1 })),
  ...(FILE_LABS[topic.id] ?? []).map((item) => ({ topic: topic.id, stage: 'reuse' as const, id: activityId(topic.id, 'reuse', item.id), max: item.max })),
])
const activityLimits = new Map(activities.map(({ id, max }) => [id, max]))

export type Evidence = Record<string, number>
export type Journey = { version: 1; evidence: Evidence; trails: string[][]; branches: PersonalConcept[]; answers: SavedAnswer[] }
export const EMPTY_JOURNEY: Journey = { version: 1, evidence: {}, trails: [], branches: [], answers: [] }

export function parsePath(raw: readonly unknown[], branches: readonly PersonalConcept[] = []): string[] {
  const path: string[] = []
  for (const value of raw) {
    if (typeof value !== 'string' || path.includes(value) || !hasConcept(value, branches)) break
    path.push(value)
  }
  return path
}

function hasConcept(id: string, branches: readonly PersonalConcept[]): boolean {
  return Boolean(liquidTopic(id) || branches.some((branch) => branch.id === id))
}

export function parseJourney(raw: unknown): Journey {
  if (typeof raw !== 'object' || raw === null || !('version' in raw) || raw.version !== 1) return EMPTY_JOURNEY
  let journey = EMPTY_JOURNEY
  if ('branches' in raw && Array.isArray(raw.branches)) {
    for (const branch of raw.branches.slice(0, MAX_BRANCHES)) journey = addBranch(journey, branch)
  }
  if ('answers' in raw && Array.isArray(raw.answers)) {
    for (const answer of raw.answers.slice(-MAX_ANSWERS)) journey = addAnswer(journey, answer)
  }
  if ('evidence' in raw && typeof raw.evidence === 'object' && raw.evidence !== null) {
    for (const [id, score] of Object.entries(raw.evidence)) journey = recordEvidence(journey, id, score)
  }
  if ('trails' in raw && Array.isArray(raw.trails)) {
    for (const trail of raw.trails) {
      if (Array.isArray(trail)) journey = recordTrail(journey, trail)
    }
  }
  return journey
}

export function recordEvidence(journey: Journey, id: string, score: unknown): Journey {
  const isPersonalCheck = () => journey.branches.some((branch) => activityId(branch.id, 'read') === id)
  const max = activityLimits.get(id) ?? (isPersonalCheck() ? 1 : undefined)
  if (max === undefined || typeof score !== 'number' || !Number.isInteger(score) || score > max || score <= (journey.evidence[id] ?? 0)) {
    return journey
  }
  return { ...journey, evidence: { ...journey.evidence, [id]: score } }
}

export function recordTrail(journey: Journey, path: readonly unknown[]): Journey {
  const validated = parsePath(path, journey.branches)
  if (!validated.length || validated.length !== path.length || journey.trails.some((trail) => trail.join() === validated.join())) return journey
  return { ...journey, trails: [...journey.trails, validated] }
}

export function addBranch(journey: Journey, value: unknown): Journey {
  if (journey.branches.length >= MAX_BRANCHES) return journey
  const result = PersonalConceptSchema.safeParse(value)
  if (!result.success) return journey
  const branch = result.data
  if (branch.id !== personalId(branch.title) || resolveDirection({ title: branch.title, kind: 'new', reason: '' }, journey.branches)) return journey
  if (branch.parentId !== null && !hasConcept(branch.parentId, journey.branches)) return journey
  return { ...journey, branches: [...journey.branches, branch] }
}

export function addAnswer(journey: Journey, value: unknown): Journey {
  const result = SavedAnswerSchema.safeParse(value)
  if (!result.success) return journey
  const answer = result.data
  if (answer.topicId !== null && !hasConcept(answer.topicId, journey.branches)) return journey
  if (journey.answers.some(({ id }) => id === answer.id)) return journey
  if (answer.directions.some((direction) => direction.kind === 'existing' && !resolveDirection(direction, journey.branches))) return journey
  return { ...journey, answers: [...journey.answers.slice(1 - MAX_ANSWERS), answer] }
}

export function weightedProgress(stages: Record<Stage, number>) {
  const total = stages.read * STAGE_WEIGHTS.read + stages.recall * STAGE_WEIGHTS.recall + stages.reuse * STAGE_WEIGHTS.reuse
  return { stages, total, complete: stages.read === 1 && stages.recall === 1 && stages.reuse === 1 }
}

function stageProgress(evidence: Evidence, topic: LiquidTopicId, stage: Stage): number {
  const items = activities.filter((activity) => activity.topic === topic && activity.stage === stage)
  return items.reduce((sum, item) => sum + (evidence[item.id] ?? 0), 0) / items.reduce((sum, item) => sum + item.max, 0)
}

export function learningProgress(evidence: Evidence, topics: readonly LiquidTopic[] = LIQUID_TOPICS) {
  const average = (stage: Stage) => topics.reduce((sum, topic) => sum + stageProgress(evidence, topic.id, stage), 0) / topics.length
  return weightedProgress({ read: average('read'), recall: average('recall'), reuse: average('reuse') })
}
