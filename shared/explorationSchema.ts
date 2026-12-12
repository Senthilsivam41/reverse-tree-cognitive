import { z } from 'zod'
import { SLUG_PATTERN } from './slug'
import { CheckSchema } from './topicSchema'

const text = (max: number) => z.string().trim().min(1).max(max)
const topicId = z.string().regex(SLUG_PATTERN).max(64)

const context = {
  topic: text(120),
  activeConcept: z.object({ title: text(120), summary: text(1600) }).optional(),
  question: text(400),
}

export const DirectionSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('existing'), topicId, reason: text(240) }),
  z.object({ kind: z.literal('new'), title: text(90), reason: text(240) }),
])

export const ContextualQuestionSchema = z.object({
  ...context,
  mode: z.enum(['question', 'direction']),
  concepts: z.array(z.object({ id: topicId, label: text(90) })).max(12),
})

export const ContextualAnswerSchema = z.object({
  reply: text(1000),
  directions: z.array(DirectionSchema).max(4),
})

export const DeepDiveRequestSchema = z.object({
  ...context,
  direction: z.object({ title: text(90), reason: text(240) }),
})

export const DeepDiveSchema = z.object({
  reading: text(1600),
  check: CheckSchema.refine((check) => check.kind === 'single', { message: 'Deep-dive checks must use one correct choice' }),
})

export type Direction = z.infer<typeof DirectionSchema>
export type ContextualQuestion = z.infer<typeof ContextualQuestionSchema>
export type ContextualAnswer = z.infer<typeof ContextualAnswerSchema>
export type DeepDiveRequest = z.infer<typeof DeepDiveRequestSchema>
