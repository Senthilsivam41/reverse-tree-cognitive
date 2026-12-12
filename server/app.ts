import express, { type NextFunction, type Request, type Response } from 'express'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { ContextualQuestionSchema, DeepDiveRequestSchema } from '../shared/explorationSchema'
import {
  AnalogyRequestSchema,
  GenerateLessonRequestSchema,
  GenerateTopicRequestSchema,
  GradeRequestSchema,
} from '../shared/topicSchema'
import { answerContextualQuestion, GenerationError, generateAnalogy, generateDeepDive, generateLesson, generateOutline, gradeAnswer } from './generate'
import { LlmUnavailableError, type LlmClient } from './llm'
import { createRateLimiter, type RateLimiter } from './rateLimit'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export type AppOptions = {
  llm: LlmClient
  limiter?: RateLimiter
  serveStatic?: boolean
}

function clientKey(req: Request): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) return forwarded.split(',')[0]!.trim()
  return req.ip || 'unknown'
}

function sendError(res: Response, status: number, error: string, details?: string[]) {
  res.status(status).json(details ? { error, details } : { error })
}

export function createApp(options: AppOptions) {
  const app = express()
  const limiter = options.limiter ?? createRateLimiter(20, 60_000)
  app.set('trust proxy', 1)
  app.use(express.json({ limit: '256kb' }))

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, llm: options.llm.configured })
  })

  app.use('/api', (req, res, next) => {
    if (req.method === 'GET') return next()
    const result = limiter.take(clientKey(req))
    if (!result.ok) {
      res.setHeader('Retry-After', String(Math.ceil(result.retryAfterMs / 1000)))
      return sendError(res, 429, 'Too many requests. Try again shortly.')
    }
    return next()
  })

  app.post('/api/topics', async (req, res, next) => {
    try {
      const body = GenerateTopicRequestSchema.safeParse(req.body)
      if (!body.success) return sendError(res, 400, 'Invalid request', body.error.issues.map((issue) => issue.message))
      const tree = await generateOutline(options.llm, body.data.topic)
      return res.json(tree)
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/topics/:id/nodes/:nodeId', async (req, res, next) => {
    try {
      const body = GenerateLessonRequestSchema.safeParse(req.body)
      if (!body.success) return sendError(res, 400, 'Invalid request', body.error.issues.map((issue) => issue.message))
      if (body.data.tree.id !== req.params.id) return sendError(res, 400, 'Tree id does not match the URL')
      const lesson = await generateLesson(options.llm, body.data.tree, req.params.nodeId!, body.data.knownTopics)
      return res.json(lesson)
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/analogy', async (req, res, next) => {
    try {
      const body = AnalogyRequestSchema.safeParse(req.body)
      if (!body.success) return sendError(res, 400, 'Invalid request', body.error.issues.map((issue) => issue.message))
      const analogy = await generateAnalogy(options.llm, body.data.topic, body.data.concept, body.data.knownTopics)
      return res.json(analogy)
    } catch (error) {
      return next(error)
    }
  })

  app.post('/api/exploration/answer', async (req, res) => {
    const body = ContextualQuestionSchema.safeParse(req.body)
    if (!body.success) return sendError(res, 400, 'Invalid question', body.error.issues.map((issue) => issue.message))
    return res.json(await answerContextualQuestion(options.llm, body.data))
  })

  app.post('/api/exploration/deep-dive', async (req, res) => {
    const body = DeepDiveRequestSchema.safeParse(req.body)
    if (!body.success) return sendError(res, 400, 'Invalid direction', body.error.issues.map((issue) => issue.message))
    return res.json(await generateDeepDive(options.llm, body.data))
  })

  app.post('/api/grade', async (req, res, next) => {
    try {
      const body = GradeRequestSchema.safeParse(req.body)
      if (!body.success) return sendError(res, 400, 'Invalid request', body.error.issues.map((issue) => issue.message))
      const grade = await gradeAnswer(options.llm, body.data.task, body.data.answer)
      return res.json(grade)
    } catch (error) {
      return next(error)
    }
  })

  if (options.serveStatic) {
    const dist = path.resolve(__dirname, '../dist')
    app.use(express.static(dist))
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(dist, 'index.html'))
    })
  }

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof LlmUnavailableError) return sendError(res, 503, error.message)
    if (error instanceof GenerationError) return sendError(res, error.status, error.message, error.details)
    if (error instanceof SyntaxError) return sendError(res, 400, 'Malformed JSON body')
    console.error(error)
    return sendError(res, 500, 'Internal server error')
  })

  return app
}
