import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { createApp } from './app'
import type { ChatMessage, LlmClient } from './llm'
import { createUnconfiguredClient } from './llm'
import { createRateLimiter } from './rateLimit'

const fixtures = path.dirname(fileURLToPath(import.meta.url)) + '/__fixtures__'
const load = (name: string) => JSON.parse(readFileSync(path.join(fixtures, name), 'utf8')) as unknown

type MockClient = LlmClient & { calls: number; responses: string[]; messages: (readonly ChatMessage[])[] }

function mockLlm(responses: string[]): MockClient {
  const client: MockClient = {
    configured: true,
    calls: 0,
    responses: [...responses],
    messages: [],
    async complete(messages) {
      client.messages.push(messages)
      const next = client.responses[client.calls]
      client.calls += 1
      if (next === undefined) throw new Error('Unexpected LLM call')
      return next
    },
  }
  return client
}

async function request(
  app: ReturnType<typeof createApp>,
  method: string,
  url: string,
  body?: unknown,
): Promise<{ status: number; json: unknown; headers: Headers }> {
  const server = app.listen(0)
  await new Promise<void>((resolve) => server.once('listening', () => resolve()))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('No port')
  try {
    const response = await fetch(`http://127.0.0.1:${address.port}${url}`, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    return { status: response.status, json: await response.json(), headers: response.headers }
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())))
  }
}

describe('API with mocked LLM', () => {
  const exploration = {
    topic: 'Liquid Clustering in Delta Lake',
    activeConcept: { title: 'File bounds', summary: 'Delta stores bounds when statistics are available.' },
    question: 'What should I explore next?',
  }

  it('sends only the question and topic context, and validates existing directions', async () => {
    const reply = {
      reply: 'Consider how the distribution of values affects the ranges.',
      directions: [{ kind: 'existing', topicId: 'uuids', reason: 'Compare ranges across files.' }],
    }
    const llm = mockLlm([JSON.stringify({ ...reply, directions: [{ ...reply.directions[0], topicId: 'unknown' }] }), JSON.stringify(reply)])
    const scoped = { ...exploration, mode: 'direction', concepts: [{ id: 'uuids', label: 'UUID ordering' }] }
    const result = await request(createApp({ llm }), 'POST', '/api/exploration/answer', {
      ...scoped, profile: 'Architect', trail: ['hive'], evidence: { read: 1 }, activeConcept: { ...scoped.activeConcept, notes: 'private' },
    })
    expect(result).toMatchObject({ status: 200, json: reply })
    expect(llm.calls).toBe(2)
    expect(JSON.parse(llm.messages[0]![1]!.content)).toEqual(scoped)
    expect(JSON.parse(llm.messages[1]![1]!.content)).toEqual(scoped)
  })

  it('rejects an invalid generated checkpoint and reports unavailable generation', async () => {
    const invalid = JSON.stringify({
      reading: 'The writer can collect statistics during the rewrite.',
      check: {
        kind: 'single', prompt: 'When can statistics be collected?', answer: 'missing', explain: 'They can be collected during writes.',
        choices: [{ id: 'write', label: 'During writes' }, { id: 'query', label: 'During query only' }],
      },
    })
    const scoped = { ...exploration, direction: { title: 'Statistics collection', reason: 'Find out when bounds are written.' } }
    const llm = mockLlm([invalid, invalid])
    const failed = await request(createApp({ llm }), 'POST', '/api/exploration/deep-dive', { ...scoped, completedGoals: ['architect'] })
    expect(failed).toMatchObject({ status: 502, json: { error: 'Model output failed validation' } })
    expect(JSON.parse(llm.messages[0]![1]!.content)).toEqual(scoped)
    const missing = await request(createApp({ llm: createUnconfiguredClient() }), 'POST', '/api/exploration/deep-dive', scoped)
    expect(missing.status).toBe(503)
  })

  it('returns a validated outline and assigns an id', async () => {
    const llm = mockLlm([JSON.stringify(load('valid-outline.json'))])
    const app = createApp({ llm })
    const result = await request(app, 'POST', '/api/topics', { topic: 'Apache Kafka' })
    expect(result.status).toBe(200)
    expect(result.json).toMatchObject({ id: 'apache-kafka', source: 'generated', title: 'Apache Kafka' })
    expect(llm.calls).toBe(1)
  })

  it('retries once after malformed output, then returns 502', async () => {
    const bad = '{not-json'
    const good = JSON.stringify(load('valid-outline.json'))
    const retry = mockLlm([bad, good])
    const retryApp = createApp({ llm: retry })
    expect((await request(retryApp, 'POST', '/api/topics', { topic: 'Apache Kafka' })).status).toBe(200)
    expect(retry.calls).toBe(2)

    const fail = mockLlm([bad, bad])
    const failApp = createApp({ llm: fail })
    const result = await request(failApp, 'POST', '/api/topics', { topic: 'Apache Kafka' })
    expect(result.status).toBe(502)
    expect(result.json).toMatchObject({ error: 'Model output failed validation' })
  })

  it('returns 422 on refusal and 503 when no key is configured', async () => {
    const refusal = mockLlm([JSON.stringify({ refusal: 'That is not a learnable topic.' })])
    const refused = await request(createApp({ llm: refusal }), 'POST', '/api/topics', { topic: 'asdf' })
    expect(refused.status).toBe(422)
    expect(refused.json).toMatchObject({ error: 'That is not a learnable topic.' })

    const missing = await request(createApp({ llm: createUnconfiguredClient() }), 'POST', '/api/topics', {
      topic: 'Kafka',
    })
    expect(missing.status).toBe(503)
  })

  it('marks official docs verified and clamps missing grade keys', async () => {
    const outline = load('valid-outline.json')
    const treeResponse = await request(createApp({ llm: mockLlm([JSON.stringify(outline)]) }), 'POST', '/api/topics', {
      topic: 'Apache Kafka',
    })
    const tree = treeResponse.json as { id: string }

    const lesson = await request(
      createApp({ llm: mockLlm([JSON.stringify(load('valid-lesson.json'))]) }),
      'POST',
      `/api/topics/${tree.id}/nodes/append-log`,
      { tree, knownTopics: ['Git'] },
    )
    expect(lesson.status).toBe(200)
    const docs = (lesson.json as { docs: { href: string; verified?: boolean }[] }).docs
    expect(docs[0]?.verified).toBe(true)
    expect(docs[1]?.verified).toBe(false)

    const grade = await request(createApp({ llm: mockLlm([JSON.stringify(load('valid-grade.json'))]) }), 'POST', '/api/grade', {
      task: {
        prompt: 'Explain the log.',
        rubric: ['offsets', 'append-only', 'producers keep writing'],
        relatedPrimitiveKeys: ['append-only-log', 'pub-sub'],
      },
      answer: 'Consumers track offsets on an append-only log.',
    })
    expect(grade.status).toBe(200)
    expect(grade.json).toMatchObject({ score: 0.75, missingPrimitiveKeys: ['pub-sub'] })
  })

  it('requires breaksWhere on analogies and rate-limits abusive clients', async () => {
    const analogy = await request(
      createApp({ llm: mockLlm([JSON.stringify(load('valid-analogy.json'))]) }),
      'POST',
      '/api/analogy',
      { topic: 'Kafka', concept: { title: 'Append-only log' }, knownTopics: ['Git'] },
    )
    expect(analogy.status).toBe(200)
    expect((analogy.json as { breaksWhere: string }).breaksWhere.length).toBeGreaterThan(10)

    const limiter = createRateLimiter(2, 60_000, () => 0)
    const app = createApp({
      llm: mockLlm([JSON.stringify(load('valid-outline.json')), JSON.stringify(load('valid-outline.json'))]),
      limiter,
    })
    expect((await request(app, 'POST', '/api/topics', { topic: 'Kafka' })).status).toBe(200)
    expect((await request(app, 'POST', '/api/topics', { topic: 'Kafka' })).status).toBe(200)
    const limited = await request(app, 'POST', '/api/topics', { topic: 'Kafka' })
    expect(limited.status).toBe(429)
  })
})
