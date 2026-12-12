import { z } from 'zod'
import { ContextualAnswerSchema, DeepDiveSchema, type Direction } from '../../../shared/explorationSchema'
import { SLUG_PATTERN, slugify } from '../../../shared/slug'
import { LIQUID_TOPICS, liquidTopic } from './curriculum'

const topicId = z.string().regex(SLUG_PATTERN).max(64)
const title = z.string().trim().min(1).max(90)

export const MAX_BRANCHES = 40
export const MAX_ANSWERS = 100
export const PersonalConceptSchema = DeepDiveSchema.extend({
  id: topicId,
  title,
  parentId: topicId.nullable(),
})
export const SavedAnswerSchema = ContextualAnswerSchema.extend({
  id: z.uuid(),
  question: z.string().trim().min(1).max(400),
  topicId: topicId.nullable(),
})

export type PersonalConcept = z.infer<typeof PersonalConceptSchema>
export type SavedAnswer = z.infer<typeof SavedAnswerSchema>

export function personalId(title: string): string {
  return `personal-${slugify(title, 54)}`
}

export function resolveDirection(direction: Direction, branches: readonly PersonalConcept[]): string | undefined {
  if (direction.kind === 'existing') {
    return liquidTopic(direction.topicId)?.id ?? branches.find(({ id }) => id === direction.topicId)?.id
  }
  const titleKey = slugify(direction.title)
  return LIQUID_TOPICS.find(({ id, label, title }) =>
    [id, slugify(label), slugify(title)].includes(titleKey),
  )?.id ?? branches.find(({ id }) => id === personalId(direction.title))?.id
}
