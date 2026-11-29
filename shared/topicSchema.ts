import { z } from 'zod'
import { PRIMITIVE_KEY_PATTERN, SLUG_PATTERN } from './slug'

const text = (max: number) => z.string().trim().min(1).max(max)
const slugId = z.string().regex(SLUG_PATTERN).max(60)
const primitiveKey = z.string().regex(PRIMITIVE_KEY_PATTERN).max(120)

export const LayerSchema = z.enum(['root', 'branch', 'leaf'])
export const BloomSchema = z.enum(['Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'])
export const EdgeKindSchema = z.enum(['HAS_COMPONENT', 'REQUIRES_PRIMITIVE'])

export const DocLinkSchema = z.object({
  href: z.url({ protocol: /^https$/ }),
  label: text(160),
  verified: z.boolean().optional(),
})

const ChoiceSchema = z.object({ id: slugId, label: text(400) })

const SingleCheckSchema = z.object({
  kind: z.literal('single'),
  prompt: text(700),
  choices: z.array(ChoiceSchema).min(2).max(6),
  answer: slugId,
  explain: text(900),
})

const MultiCheckSchema = z.object({
  kind: z.literal('multi'),
  prompt: text(700),
  choices: z.array(ChoiceSchema).min(2).max(6),
  answer: z.array(slugId).min(1).max(6),
  explain: text(900),
})

export const CheckSchema = z
  .discriminatedUnion('kind', [SingleCheckSchema, MultiCheckSchema])
  .superRefine((check, ctx) => {
    const ids = check.choices.map((choice) => choice.id)
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: 'custom', message: 'Choice ids must be unique', path: ['choices'] })
    }
    const answers = check.kind === 'single' ? [check.answer] : check.answer
    for (const answer of answers) {
      if (!ids.includes(answer)) {
        ctx.addIssue({ code: 'custom', message: `Answer "${answer}" is not one of the choices`, path: ['answer'] })
      }
    }
  })

export const ReuseTaskSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('choice'), check: CheckSchema }),
  z.object({
    kind: z.literal('freeform'),
    mode: z.enum(['scenario', 'explain']),
    prompt: text(1200),
    rubric: z.array(text(300)).min(1).max(6),
    relatedPrimitiveKeys: z.array(primitiveKey).max(8),
  }),
  z.object({ kind: z.literal('lab'), labKey: slugId, prompt: text(1200) }),
])

export const NodeLessonSchema = z.object({
  bloom: BloomSchema,
  why: text(2400),
  steps: z.array(text(300)).min(1).max(6),
  hints: z.array(text(600)).min(1).max(4),
  docs: z.array(DocLinkSchema).min(1).max(4),
  check: CheckSchema,
  recall: z.array(CheckSchema).min(1).max(5),
  reuse: ReuseTaskSchema,
})

export const GeneratedLessonSchema = NodeLessonSchema.superRefine((lesson, ctx) => {
  if (lesson.reuse.kind === 'lab') {
    ctx.addIssue({ code: 'custom', message: 'Generated lessons must use a choice or freeform reuse task', path: ['reuse'] })
  }
})

export const TreeNodeSchema = z.object({
  id: slugId,
  primitiveKey,
  layer: LayerSchema,
  title: text(90),
  subtitle: text(140),
  minutes: z.number().int().min(5).max(120),
  lesson: NodeLessonSchema.optional(),
})

export const EdgeSchema = z.object({ from: slugId, to: slugId, kind: EdgeKindSchema })

export const DiagnosticQuestionSchema = z
  .object({
    id: slugId,
    kicker: text(60),
    prompt: text(700),
    mapsTo: slugId.nullable(),
    choices: z
      .array(z.object({ id: slugId, label: text(400), correct: z.boolean().optional() }))
      .min(2)
      .max(5),
  })
  .superRefine((question, ctx) => {
    const correct = question.choices.filter((choice) => choice.correct).length
    if (correct !== 1) {
      ctx.addIssue({ code: 'custom', message: 'A diagnostic question needs exactly one correct choice', path: ['choices'] })
    }
  })

export const OutlineSchema = z.object({
  title: text(90),
  hook: text(240),
  problem: text(1600),
  objectives: z.array(text(200)).min(2).max(5),
  nodes: z.array(TreeNodeSchema.omit({ lesson: true })).min(3).max(20),
  edges: z.array(EdgeSchema).min(2).max(80),
  diagnostic: z.array(DiagnosticQuestionSchema).max(6),
})

export const TopicTreeSchema = OutlineSchema.extend({
  id: slugId,
  source: z.enum(['curated', 'generated']),
  figureKey: slugId.optional(),
  nodes: z.array(TreeNodeSchema).min(3).max(20),
})

export const OutlineResponseSchema = z.union([z.object({ refusal: text(400) }), OutlineSchema])

export const AnalogySchema = z.object({
  fromTopic: text(80),
  mapping: z
    .array(z.object({ familiar: text(200), concept: text(200) }))
    .min(2)
    .max(6),
  breaksWhere: text(600),
})

export const GradeSchema = z.object({
  score: z.number().min(0).max(1),
  feedback: text(1200),
  missingPrimitiveKeys: z.array(primitiveKey).max(8),
})

export const KnownTopicsSchema = z.array(text(80)).max(12)

export const GenerateTopicRequestSchema = z.object({ topic: text(120) })

export const GenerateLessonRequestSchema = z.object({
  tree: TopicTreeSchema,
  knownTopics: KnownTopicsSchema,
})

export const AnalogyRequestSchema = z.object({
  topic: text(90),
  concept: z.object({ title: text(90), why: z.string().max(2400).optional() }),
  knownTopics: z.array(text(80)).min(1).max(8),
})

export const GradeRequestSchema = z.object({
  task: z.object({
    prompt: text(1200),
    rubric: z.array(text(300)).min(1).max(6),
    relatedPrimitiveKeys: z.array(primitiveKey).max(8),
  }),
  answer: text(4000),
})

export type Layer = z.infer<typeof LayerSchema>
export type Bloom = z.infer<typeof BloomSchema>
export type EdgeKind = z.infer<typeof EdgeKindSchema>
export type DocLink = z.infer<typeof DocLinkSchema>
export type Check = z.infer<typeof CheckSchema>
export type SingleCheck = Extract<Check, { kind: 'single' }>
export type MultiCheck = Extract<Check, { kind: 'multi' }>
export type ReuseTask = z.infer<typeof ReuseTaskSchema>
export type FreeformTask = Extract<ReuseTask, { kind: 'freeform' }>
export type NodeLesson = z.infer<typeof NodeLessonSchema>
export type TreeNode = z.infer<typeof TreeNodeSchema>
export type Edge = z.infer<typeof EdgeSchema>
export type DiagnosticQuestion = z.infer<typeof DiagnosticQuestionSchema>
export type Outline = z.infer<typeof OutlineSchema>
export type TopicTree = z.infer<typeof TopicTreeSchema>
export type Analogy = z.infer<typeof AnalogySchema>
export type Grade = z.infer<typeof GradeSchema>
