import { ContextualAnswerSchema, DeepDiveSchema, type ContextualQuestion, type DeepDiveRequest } from '../../shared/explorationSchema'
import {
  AnalogySchema,
  GradeSchema,
  NodeLessonSchema,
  TopicTreeSchema,
  type Analogy,
  type Grade,
  type NodeLesson,
  type TopicTree,
} from '../../shared/topicSchema'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: string[],
  ) {
    super(message)
  }
}

async function post<T>(path: string, body: unknown, schema: { parse: (value: unknown) => T }): Promise<T> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  } catch {
    throw new ApiError('Could not reach the generation server.', 0)
  }
  const json = (await response.json().catch(() => ({}))) as { error?: string; details?: string[] }
  if (!response.ok) {
    throw new ApiError(json.error ?? `Request failed (${response.status})`, response.status, json.details)
  }
  return schema.parse(json)
}

export function generateTopic(topic: string): Promise<TopicTree> {
  return post('/api/topics', { topic }, TopicTreeSchema)
}

export async function isGenerationAvailable(signal: AbortSignal): Promise<boolean> {
  const response = await fetch('/api/health', { signal })
  if (!response.ok) return false
  const health: { llm?: unknown } | null = await response.json()
  return health?.llm === true
}

export function requestContextualAnswer(request: ContextualQuestion) {
  return post('/api/exploration/answer', request, ContextualAnswerSchema)
}

export function requestDeepDive(request: DeepDiveRequest) {
  return post('/api/exploration/deep-dive', request, DeepDiveSchema)
}

export function generateLesson(tree: TopicTree, nodeId: string, knownTopics: readonly string[]): Promise<NodeLesson> {
  return post(`/api/topics/${tree.id}/nodes/${nodeId}`, { tree, knownTopics }, NodeLessonSchema)
}

export function generateAnalogy(
  topic: string,
  concept: { title: string; why?: string },
  knownTopics: readonly string[],
): Promise<Analogy> {
  return post('/api/analogy', { topic, concept, knownTopics }, AnalogySchema)
}

export function gradeAnswer(
  task: { prompt: string; rubric: readonly string[]; relatedPrimitiveKeys: readonly string[] },
  answer: string,
): Promise<Grade> {
  return post('/api/grade', { task, answer }, GradeSchema)
}
