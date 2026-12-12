import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BrainProgress } from './BrainProgress'
import { WalkthroughRead, WalkthroughRecall, WalkthroughReuse } from './Activities'
import { DEFAULT_QUESTIONS, LIQUID_PATH, LIQUID_TITLE, LIQUID_TOPICS, liquidTopic, seededQuestion, type LiquidTopicId } from './curriculum'
import { useLiquidJourney } from './journeyStore'
import { learningProgress, parsePath, type Stage } from './progress'
import './walkthrough.css'

const STAGE_LINKS = [{ id: 'read', label: 'Read' }, { id: 'recall', label: 'Revise / Recall' }, { id: 'reuse', label: 'Reuse / Apply' }] as const
const DEEP_DIVES: Record<LiquidTopicId, string> = {
  why: 'See why a selective lookup benefits from a better file layout.',
  statistics: 'Predict which files min and max can rule out.',
  uuids: 'Compare random IDs and time-ordered IDs.',
  hive: 'Compare date directories, buckets, and file bounds.',
  optimize: 'Trace the same lookup before and after a rewrite.',
}

type PreviousAnswer = { path: LiquidTopicId[]; id: string }

function locationFor(path: LiquidTopicId[], stage: Stage = 'read', answer?: string, back?: PreviousAnswer) {
  const query = new URLSearchParams()
  if (path.length) query.set('path', path.join(','))
  if (stage !== 'read') query.set('stage', stage)
  if (answer) query.set('answer', answer)
  if (back) {
    query.set('back', back.id)
    if (back.path.length) query.set('from', back.path.join(','))
  }
  return query.size ? `${LIQUID_PATH}?${query}` : LIQUID_PATH
}

function extendPath(path: LiquidTopicId[], topic: LiquidTopicId): LiquidTopicId[] {
  const position = path.indexOf(topic)
  return position === -1 ? [...path, topic] : path.slice(0, position + 1)
}

export function LiquidWalkthrough() {
  const [query, setQuery] = useSearchParams()
  const [question, setQuestion] = useState('')
  const { journey, visit } = useLiquidJourney()
  const route = query.get('path') ?? ''
  const path = parsePath(route.split(','))
  const active = liquidTopic(path.at(-1) ?? '')
  const stageValue = query.get('stage')
  const stage = stageValue === 'recall' || stageValue === 'reuse' ? stageValue : 'read'
  const answer = DEFAULT_QUESTIONS.find(({ id }) => id === query.get('answer'))
  const previous = DEFAULT_QUESTIONS.find(({ id }) => id === query.get('back'))
  const back = previous && { id: previous.id, path: parsePath((query.get('from') ?? '').split(',')) }
  const [unmatchedQuestion, setUnmatchedQuestion] = useState<string | null>(null)
  const score = learningProgress(journey.evidence)

  useEffect(() => { document.title = `${LIQUID_TITLE} · ReverseTree` }, [])
  useEffect(() => { visit(parsePath(route.split(','))) }, [route, visit])

  function showAnswer(id: string | undefined) {
    setQuery((previous) => {
      const next = new URLSearchParams(previous)
      if (id) next.set('answer', id)
      else next.delete('answer')
      return next
    })
  }

  return (
    <main id="content" className="main liquid-workspace">
      <nav aria-label="Current learning route" className="liquid-breadcrumb">
        <Link to={LIQUID_PATH}>Walkthrough</Link>
        {path.map((id, index) => (
          <Link key={id} aria-current={index === path.length - 1 ? 'page' : undefined} to={locationFor(path.slice(0, index + 1))}>
            {liquidTopic(id)?.label}
          </Link>
        ))}
      </nav>
      <h1 className="display">{LIQUID_TITLE}</h1>
      <p className="lede">One customer lookup. Follow your questions from file statistics to the layout on disk.</p>
      <div className="liquid-jump"><a href="#liquid-topics">All topics</a><a href="#liquid-progress">View progress</a></div>
      <div className="liquid-grid">
        <div>
          <section className="panel liquid-ask" aria-labelledby="liquid-ask-title">
            <h2 id="liquid-ask-title">Ask about {active?.label.toLowerCase() ?? 'the lookup'}</h2>
            <form className="liquid-question" onSubmit={(event) => {
              event.preventDefault()
              const value = question.trim()
              if (!value) return
              const result = seededQuestion(value)
              setUnmatchedQuestion(result ? null : `${route}:${query.get('stage') ?? ''}`)
              showAnswer(result?.id)
            }}>
              <label className="sr-only" htmlFor="liquid-question">Your question</label>
              <input id="liquid-question" type="search" placeholder="Why does this query read so many files?" value={question}
                maxLength={400} onChange={(event) => { setQuestion(event.target.value); setUnmatchedQuestion(null) }} />
              <button type="submit" className="btn btn-primary" disabled={!question.trim()}>Ask</button>
            </form>
            {answer ? (
              <div className="liquid-answer" aria-live="polite">
                <h3>{answer.prompt}</h3>
                <p>{answer.reply}</p>
                <ul className="liquid-links" aria-label="Suggested deep dives">
                  {answer.links.filter((id) => id !== active?.id).map((id) => (
                    <li key={id}>
                      <Link to={locationFor(extendPath(path, id), 'read', undefined, { id: answer.id, path })}>{liquidTopic(id)?.label}</Link>
                      <span className="liquid-dive">{DEEP_DIVES[id]}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <>
                {unmatchedQuestion === `${route}:${query.get('stage') ?? ''}` && <p role="status">Try a question about file bounds, UUIDs, Hive partitions, or OPTIMIZE.</p>}
                {back && <Link className="liquid-back" to={locationFor(back.path, 'read', back.id)}>Back to the previous answer</Link>}
                <div className="liquid-seeds">
                  <Link to={locationFor(path, stage, 'intro', back)}>Why use liquid clustering?</Link>
                  <Link to={locationFor(path, stage, 'next', back)}>What could I explore next?</Link>
                </div>
              </>
            )}
          </section>
          {active ? (
            <section className="panel liquid-topic" aria-labelledby="liquid-topic-title">
              <h2 id="liquid-topic-title">{active.title}</h2>
              <nav className="liquid-stage-nav" aria-label="Learning stages">
                {STAGE_LINKS.map((item) => <Link key={item.id} aria-current={stage === item.id ? 'page' : undefined}
                  to={locationFor(path, item.id, answer?.id, back)}>{item.label}</Link>)}
              </nav>
              <div key={`${active.id}:${stage}`}>
                {stage === 'read' && <WalkthroughRead topic={active} background={
                  active.id === 'statistics' || active.id === 'why' ? undefined : locationFor(extendPath(path, 'statistics'))
                } />}
                {stage === 'recall' && <WalkthroughRecall topic={active} />}
                {stage === 'reuse' && <WalkthroughReuse topic={active} />}
              </div>
            </section>
          ) : <p className="liquid-prompt">Choose a question to start, or open any of the five topics.</p>}
        </div>
        <aside className="liquid-aside">
          <BrainProgress progress={score} title="Walkthrough" />
          <nav id="liquid-topics" tabIndex={-1} className="panel liquid-map" aria-label="Liquid Clustering topics">
            <h2>Topics</h2>
            <ul className="liquid-links">
              {LIQUID_TOPICS.map((topic) => <li key={topic.id}><Link to={locationFor(extendPath(path, topic.id))}
                aria-current={active?.id === topic.id ? 'page' : undefined}>{topic.label}</Link></li>)}
            </ul>
          </nav>
          {journey.trails.length > 0 && (
            <details className="panel liquid-map">
              <summary>Explored routes · {journey.trails.length}</summary>
              <ul className="liquid-links">
                {journey.trails.map((trail) => <li key={trail.join()}><Link to={locationFor(trail)}>{trail.map((id) => liquidTopic(id)?.label).join(' → ')}</Link></li>)}
              </ul>
            </details>
          )}
        </aside>
      </div>
    </main>
  )
}
