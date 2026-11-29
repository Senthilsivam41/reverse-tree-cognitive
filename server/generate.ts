import { z } from 'zod'
import { isOfficialDoc } from '../shared/docAllowlist'
import { slugify } from '../shared/slug'
import {
  AnalogySchema,
  GeneratedLessonSchema,
  GradeSchema,
  OutlineResponseSchema,
  type Analogy,
  type Grade,
  type NodeLesson,
  type Outline,
  type TopicTree,
} from '../shared/topicSchema'
import { validateTree, withImpliedRequirements } from '../shared/treeValidation'
import type { ChatMessage, LlmClient } from './llm'
import { LlmUnavailableError, LlmUpstreamError } from './llm'
import { analogyMessages } from './prompts/analogy'
import { gradeMessages } from './prompts/grade'
import { lessonMessages } from './prompts/lesson'
import { MAX_NODES, MIN_NODES, outlineMessages } from './prompts/outline'

export class GenerationError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: string[],
  ) {
    super(message)
  }
}

export function parseJsonObject(raw: string): unknown {
  const trimmed = raw.trim()
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  const body = fenced ? fenced[1]! : trimmed
  try {
    return JSON.parse(body) as unknown
  } catch {
    throw new GenerationError('Model returned invalid JSON', 502)
  }
}

function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => `${issue.path.join('.') || 'root'}: ${issue.message}`)
}

async function completeJson<T>(
  llm: LlmClient,
  messages: readonly ChatMessage[],
  schema: z.ZodType<T>,
  maxTokens: number,
): Promise<T> {
  if (!llm.configured) throw new LlmUnavailableError()
  let lastErrors: string[] = []
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const request =
      attempt === 0
        ? messages
        : [
            ...messages,
            {
              role: 'user' as const,
              content: `Your previous JSON failed validation:\n${lastErrors.map((item) => `- ${item}`).join('\n')}\nReturn corrected JSON only.`,
            },
          ]
    let raw: string
    try {
      raw = await llm.complete(request, { maxTokens })
    } catch (error) {
      if (error instanceof LlmUnavailableError) throw error
      if (error instanceof LlmUpstreamError) throw new GenerationError(error.message, 502)
      throw new GenerationError(error instanceof Error ? error.message : 'Generation failed', 502)
    }
    let parsed: unknown
    try {
      parsed = parseJsonObject(raw)
    } catch (error) {
      if (error instanceof GenerationError) {
        lastErrors = [error.message]
        continue
      }
      throw error
    }
    const result = schema.safeParse(parsed)
    if (result.success) return result.data
    lastErrors = formatIssues(result.error)
  }
  throw new GenerationError('Model output failed validation', 502, lastErrors)
}

function markDocs(lesson: NodeLesson): NodeLesson {
  return {
    ...lesson,
    docs: lesson.docs.map((doc) => ({ ...doc, verified: isOfficialDoc(doc.href) })),
  }
}

export async function generateOutline(llm: LlmClient, topic: string): Promise<TopicTree> {
  const response = await completeJson(llm, outlineMessages(topic), OutlineResponseSchema, 3500)
  if ('refusal' in response) throw new GenerationError(response.refusal, 422)
  const outline = response as Outline
  if (outline.nodes.length < MIN_NODES || outline.nodes.length > MAX_NODES) {
    throw new GenerationError(`Outline must have ${MIN_NODES}-${MAX_NODES} nodes`, 502, [
      `Got ${outline.nodes.length} nodes`,
    ])
  }
  const id = slugify(outline.title)
  const tree = withImpliedRequirements({
    ...outline,
    id,
    source: 'generated' as const,
  })
  const check = validateTree(tree)
  if (!check.ok) throw new GenerationError('Outline graph is invalid', 502, check.errors)
  return tree
}

export async function generateLesson(
  llm: LlmClient,
  tree: TopicTree,
  nodeId: string,
  knownTopics: readonly string[],
): Promise<NodeLesson> {
  const node = tree.nodes.find((item) => item.id === nodeId)
  if (!node) throw new GenerationError(`Unknown node "${nodeId}"`, 404)
  const lesson = await completeJson(llm, lessonMessages(tree, node, knownTopics), GeneratedLessonSchema, 2800)
  return markDocs(lesson)
}

export async function generateAnalogy(
  llm: LlmClient,
  topic: string,
  concept: { title: string; why?: string | undefined },
  knownTopics: readonly string[],
): Promise<Analogy> {
  return completeJson(llm, analogyMessages(topic, concept, knownTopics), AnalogySchema, 1200)
}

export async function gradeAnswer(
  llm: LlmClient,
  task: { prompt: string; rubric: readonly string[]; relatedPrimitiveKeys: readonly string[] },
  answer: string,
): Promise<Grade> {
  const grade = await completeJson(llm, gradeMessages(task, answer), GradeSchema, 900)
  const allowed = new Set(task.relatedPrimitiveKeys)
  return {
    ...grade,
    score: Math.max(0, Math.min(1, grade.score)),
    missingPrimitiveKeys: grade.missingPrimitiveKeys.filter((key) => allowed.has(key)),
  }
}
