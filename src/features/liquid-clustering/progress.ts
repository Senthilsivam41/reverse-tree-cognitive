import { LIQUID_TOPICS, liquidTopic, type LiquidTopic, type LiquidTopicId } from './curriculum'
import { FILE_LABS } from './fileSkipping'

export const STAGE_WEIGHTS = { read: 30, recall: 30, reuse: 40 } as const
export type Stage = keyof typeof STAGE_WEIGHTS
export const MILESTONES = [25, 50, 75, 100] as const

export const activityId = (topic: LiquidTopicId, stage: Stage, key: string | number = 0) => `${topic}/${stage}/${key}`

const activities = LIQUID_TOPICS.flatMap((topic) => [
  { topic: topic.id, stage: 'read' as const, id: activityId(topic.id, 'read'), max: 1 },
  ...topic.recall.map((_, index) => ({ topic: topic.id, stage: 'recall' as const, id: activityId(topic.id, 'recall', index), max: 1 })),
  ...topic.reuse.map((_, index) => ({ topic: topic.id, stage: 'reuse' as const, id: activityId(topic.id, 'reuse', index), max: 1 })),
  ...(FILE_LABS[topic.id] ?? []).map((item) => ({ topic: topic.id, stage: 'reuse' as const, id: activityId(topic.id, 'reuse', item.id), max: item.max })),
])
const activityLimits = new Map(activities.map(({ id, max }) => [id, max]))

export type Evidence = Record<string, number>
export type Journey = { version: 1; evidence: Evidence; trails: LiquidTopicId[][] }
export const EMPTY_JOURNEY: Journey = { version: 1, evidence: {}, trails: [] }

export function parsePath(raw: readonly unknown[]): LiquidTopicId[] {
  const path: LiquidTopicId[] = []
  for (const value of raw) {
    const topic = typeof value === 'string' ? liquidTopic(value) : undefined
    if (!topic || path.includes(topic.id)) break
    path.push(topic.id)
  }
  return path
}

export function parseJourney(raw: unknown): Journey {
  if (typeof raw !== 'object' || raw === null || !('version' in raw) || raw.version !== 1) return EMPTY_JOURNEY
  let journey = EMPTY_JOURNEY
  if ('evidence' in raw && typeof raw.evidence === 'object' && raw.evidence !== null) {
    for (const [id, score] of Object.entries(raw.evidence)) journey = recordEvidence(journey, id, score)
  }
  if ('trails' in raw && Array.isArray(raw.trails)) {
    for (const trail of raw.trails) {
      if (Array.isArray(trail)) journey = recordTrail(journey, parsePath(trail))
    }
  }
  return journey
}

export function recordEvidence(journey: Journey, id: string, score: unknown): Journey {
  const max = activityLimits.get(id)
  if (max === undefined || typeof score !== 'number' || !Number.isInteger(score) || score > max || score <= (journey.evidence[id] ?? 0)) {
    return journey
  }
  return { ...journey, evidence: { ...journey.evidence, [id]: score } }
}

export function recordTrail(journey: Journey, path: LiquidTopicId[]): Journey {
  if (path.length === 0 || journey.trails.some((trail) => trail.join() === path.join())) return journey
  return { ...journey, trails: [...journey.trails, path] }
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
