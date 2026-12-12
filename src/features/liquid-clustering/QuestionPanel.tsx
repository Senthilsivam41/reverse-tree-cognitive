import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { Direction } from '../../../shared/explorationSchema'
import { ApiError, requestContextualAnswer, requestDeepDive } from '../../api/client'
import { DEFAULT_QUESTIONS, LIQUID_TITLE, LIQUID_TOPICS, liquidTopic, seededQuestion, type LiquidTopicId } from './curriculum'
import { MAX_BRANCHES, personalId, resolveDirection } from './exploration'
import { useLiquidJourney } from './journeyStore'
import { type Stage } from './progress'
import { extendPath, locationFor, type PreviousAnswer } from './routes'

const DEEP_DIVES: Record<LiquidTopicId, string> = {
  why: 'See why a selective lookup benefits from a better file layout.',
  statistics: 'Predict which files min and max can rule out.',
  uuids: 'Compare random IDs and time-ordered IDs.',
  hive: 'Compare date directories, buckets, and file bounds.',
  optimize: 'Trace the same lookup before and after a rewrite.',
}

const NEXT_TOPICS: Record<LiquidTopicId, LiquidTopicId[]> = {
  why: ['statistics', 'hive', 'optimize'],
  statistics: ['uuids', 'hive', 'optimize'],
  uuids: ['optimize', 'statistics', 'hive'],
  hive: ['statistics', 'optimize', 'why'],
  optimize: ['uuids', 'hive', 'statistics'],
}

const CONCEPTS = LIQUID_TOPICS.map(({ id, label }) => ({ id, label }))
const ASKS_FOR_DIRECTION = /\b(next|stuck|where.+start|what.+explore)\b/i
const existingDirection = (topicId: LiquidTopicId): Direction => ({ kind: 'existing', topicId, reason: DEEP_DIVES[topicId] })

type Operation =
  | { kind: 'answer'; question: string }
  | { kind: 'branch'; direction: Extract<Direction, { kind: 'new' }>; question: string; back: PreviousAnswer }
type Feedback = { location: string; operation: Operation; error?: string }

export function QuestionPanel({ path, stage, answerId, back }: {
  path: string[]
  stage: Stage
  answerId?: string
  back?: PreviousAnswer
}) {
  const location = useLocation()
  const navigate = useNavigate()
  const { journey, saveAnswer, saveBranch, revision } = useLiquidJourney()
  const [question, setQuestion] = useState('')
  const [feedback, setFeedback] = useState<Feedback>()
  const currentRequest = useRef<Operation | undefined>(undefined)
  const answerHeading = useRef<HTMLHeadingElement>(null)
  const activeId = path.at(-1) ?? null
  const curated = liquidTopic(activeId ?? '')
  const personal = journey.branches.find(({ id }) => id === activeId)
  const active = curated ?? personal
  const label = curated?.label ?? personal?.title
  const displayFeedback = feedback?.location === location.key ? feedback : undefined
  const visited = new Set(journey.trails.flat())
  const byUnvisited = (a: string, b: string) => Number(visited.has(a)) - Number(visited.has(b))

  useLayoutEffect(() => {
    setFeedback((previous) => previous?.location === location.key ? previous : undefined)
    return () => { currentRequest.current = undefined }
  }, [location.key])
  useEffect(() => { answerHeading.current?.focus({ preventScroll: true }) }, [answerId])

  const seed = DEFAULT_QUESTIONS.find(({ id }) => id === answerId)
  const saved = journey.answers.find(({ id, topicId }) => id === answerId && topicId === activeId)
  const seedLinks = seed?.id === 'next'
    ? [...(curated ? NEXT_TOPICS[curated.id] : seed.links)].sort(byUnvisited)
    : seed?.links
  const directions = saved?.directions ?? seedLinks?.map(existingDirection) ?? []
  const displayed = directions.flatMap((direction) => {
    const id = resolveDirection(direction, journey.branches)
    const title = id
      ? liquidTopic(id)?.label ?? journey.branches.find((branch) => branch.id === id)?.title
      : direction.kind === 'new' ? direction.title : undefined
    return title && id !== activeId ? [{ id, title, direction }] : []
  }).filter((item, index, items) => {
    const key = item.id ?? personalId(item.title)
    return items.findIndex((other) => (other.id ?? personalId(other.title)) === key) === index
  })
  const answer = seed
    ? { id: seed.id, question: seed.prompt, reply: seed.id === 'next' && label
      ? `From ${label}, pick a direction based on what you want to understand next.`
      : seed.reply }
    : saved

  function showAnswer(id: string) {
    currentRequest.current = undefined
    setFeedback(undefined)
    void navigate(locationFor(path, stage, id, back))
  }

  async function run(operation: Operation) {
    if (currentRequest.current === operation) return
    currentRequest.current = operation
    const { pathname, search } = window.location
    const stillActive = () => currentRequest.current === operation
      && window.location.pathname === pathname && window.location.search === search
    setFeedback({ location: location.key, operation })
    const context = {
      topic: LIQUID_TITLE,
      question: operation.question,
      activeConcept: active && { title: active.title, summary: active.reading },
    }
    try {
      if (operation.kind === 'answer') {
        const mode = ASKS_FOR_DIRECTION.test(operation.question) ? 'direction' : 'question'
        const response = await requestContextualAnswer({ ...context, concepts: CONCEPTS, mode })
        if (!stillActive()) return
        if (mode === 'direction') {
          response.directions.sort((a, b) => byUnvisited(
            resolveDirection(a, journey.branches) ?? '', resolveDirection(b, journey.branches) ?? '',
          ))
        }
        const saved = { ...response, id: crypto.randomUUID(), question: operation.question, topicId: activeId }
        saveAnswer(saved)
        showAnswer(saved.id)
      } else {
        const direction = operation.direction
        const id = personalId(direction.title)
        const { title, reason } = direction
        const lesson = await requestDeepDive({ ...context, direction: { title, reason } })
        const saved = saveBranch({ ...lesson, id, title, parentId: activeId }, revision)
        if (!stillActive()) return
        if (!saved) throw new Error('Could not save branch')
        currentRequest.current = undefined
        setFeedback(undefined)
        void navigate(locationFor(extendPath(path, id), 'read', undefined, operation.back))
      }
    } catch (error) {
      if (!stillActive()) return
      currentRequest.current = undefined
      if (error instanceof ApiError && error.status === 503 && operation.kind === 'answer'
        && ASKS_FOR_DIRECTION.test(operation.question)) {
        showAnswer('next')
        return
      }
      const message = error instanceof ApiError && error.status === 503
        ? 'AI assistance is unavailable on this server.'
        : operation.kind === 'answer' ? 'Could not answer this question.' : 'Could not open this deep dive.'
      setFeedback({ location: location.key, operation, error: message })
    }
  }

  return (
    <section className="panel liquid-ask" aria-labelledby="liquid-ask-title">
      <h2 id="liquid-ask-title">Ask about {label ?? 'the lookup'}</h2>
      <form className="liquid-question" onSubmit={(event) => {
        event.preventDefault()
        const value = question.trim()
        if (!value) return
        const seed = seededQuestion(value)
        if (seed && seed.id !== 'next') showAnswer(seed.id)
        else void run({ kind: 'answer', question: value })
      }}>
        <label className="sr-only" htmlFor="liquid-question">Your question</label>
        <input id="liquid-question" type="search" placeholder="Ask about this topic"
          value={question} maxLength={400} onChange={(event) => setQuestion(event.target.value)} />
        <button type="submit" className="btn btn-primary"
          disabled={!question.trim() || (displayFeedback?.operation.kind === 'answer' && !displayFeedback.error)}>Ask</button>
      </form>
      {back && <Link className="liquid-back" to={locationFor(back.path, back.stage, back.id)}>Back to the previous answer</Link>}
      {answer ? (
        <div className="liquid-answer">
          <h3 ref={answerHeading} tabIndex={-1}>{answer.question}</h3>
          <p>{answer.reply}</p>
          {displayed.length > 0 && <ul className="liquid-links" aria-label="Suggested deep dives">
            {displayed.map(({ id, title, direction }) => {
              const origin = { id: answer.id, path, stage }
              return (
                <li key={id ?? personalId(title)}>
                  {id
                    ? <Link to={locationFor(extendPath(path, id), 'read', undefined, origin)}>{title}</Link>
                    : direction.kind === 'new' && <button type="button" className="btn btn-ghost liquid-direction"
                      disabled={journey.branches.length >= MAX_BRANCHES ||
                        (displayFeedback?.operation.kind === 'branch' && !displayFeedback.error)}
                      onClick={() => void run({ kind: 'branch', direction, question: answer.question, back: origin })}>{title}</button>}
                  <span className="liquid-dive">{direction.reason}</span>
                </li>
              )
            })}
          </ul>}
          {journey.branches.length >= MAX_BRANCHES && displayed.some(({ id }) => !id) &&
            <p className="fine">This walkthrough has reached its {MAX_BRANCHES}-branch limit. Saved branches are still available.</p>}
        </div>
      ) : (
        <div className="liquid-seeds">
          <Link to={locationFor(path, stage, 'intro', back)}>Why use liquid clustering?</Link>
          <Link to={locationFor(path, stage, 'next', back)}>What could I explore next?</Link>
        </div>
      )}
      {displayFeedback && (
        <div className="liquid-request">
          <p role="status">{displayFeedback.error ?? (displayFeedback.operation.kind === 'answer'
            ? 'Preparing an answer…' : `Opening ${displayFeedback.operation.direction.title}…`)}</p>
          {displayFeedback.error && <button className="btn" type="button"
            onClick={() => void run(displayFeedback.operation)}>Retry</button>}
        </div>
      )}
    </section>
  )
}
