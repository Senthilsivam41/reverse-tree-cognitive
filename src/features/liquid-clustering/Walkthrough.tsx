import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CheckQuestion } from '../../components/CheckQuestion'
import { BrainProgress } from './BrainProgress'
import { WalkthroughRead, WalkthroughRecall, WalkthroughReuse } from './Activities'
import { DEFAULT_QUESTIONS, LIQUID_PATH, LIQUID_TITLE, LIQUID_TOPICS, liquidTopic } from './curriculum'
import { useLiquidJourney } from './journeyStore'
import { activityId, learningProgress, parsePath } from './progress'
import { QuestionPanel } from './QuestionPanel'
import { extendPath, locationFor, parseStage, THREE_FILE_CHALLENGE } from './routes'
import './walkthrough.css'

const STAGE_LINKS = [{ id: 'read', label: 'Read' }, { id: 'recall', label: 'Revise / Recall' }, { id: 'reuse', label: 'Reuse / Apply' }] as const

export function LiquidWalkthrough() {
  const [query] = useSearchParams()
  const { journey, visit, record } = useLiquidJourney()
  const path = parsePath((query.get('path') ?? '').split(','), journey.branches)
  const route = path.join(',')
  const activeId = path.at(-1)
  const active = liquidTopic(activeId ?? '')
  const personal = journey.branches.find(({ id }) => id === activeId)
  const stage = parseStage(query.get('stage'))
  const isThreeFileChallenge = route === 'statistics' && stage === 'reuse'
  const answerId = query.get('answer') ?? undefined
  const previousId = query.get('back')
  const fromPath = parsePath((query.get('from') ?? '').split(','), journey.branches)
  const previous = DEFAULT_QUESTIONS.some(({ id }) => id === previousId)
    || journey.answers.some(({ id, topicId }) => id === previousId && topicId === (fromPath.at(-1) ?? null))
  const back = previousId && previous ? { id: previousId, path: fromPath, stage: parseStage(query.get('fromStage')) } : undefined
  const labelFor = (id: string) => liquidTopic(id)?.label ?? journey.branches.find((branch) => branch.id === id)?.title
  const score = learningProgress(journey.evidence)
  const topicHeading = useRef<HTMLHeadingElement>(null)
  const lastRoute = useRef(route)
  const questionPanel = <QuestionPanel key="questions" path={path} stage={stage} answerId={answerId} back={back} />

  useEffect(() => { document.title = `${LIQUID_TITLE} · ReverseTree` }, [])
  useEffect(() => {
    if (route) visit(route.split(','))
    if (lastRoute.current !== route) {
      lastRoute.current = route
      if (!answerId && !isThreeFileChallenge) topicHeading.current?.focus()
    }
  }, [route, visit, answerId, isThreeFileChallenge])

  useEffect(() => {
    if (!isThreeFileChallenge || answerId) return
    const heading = document.getElementById('liquid-file-lab-title')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start' })
  }, [isThreeFileChallenge, answerId])

  return (
    <main id="content" className="main liquid-workspace">
      <nav aria-label="Current learning route" className="liquid-breadcrumb">
        <Link to={LIQUID_PATH}>Walkthrough</Link>
        {path.map((id, index) => (
          <span className="liquid-crumb" key={id}>
            <span aria-hidden="true">/</span>
            <Link aria-current={index === path.length - 1 ? 'page' : undefined} to={locationFor(path.slice(0, index + 1))}>
              {labelFor(id)}
            </Link>
          </span>
        ))}
      </nav>
      <h1 className="display">{LIQUID_TITLE}</h1>
      <p className="lede">One customer lookup. Follow your questions from file statistics to the layout on disk.</p>
      <div className="liquid-jump"><a href="#liquid-topics">All topics</a><a href="#liquid-progress">View progress</a></div>
      <div className="liquid-grid">
        <div>
          {!active && !personal && (
            <section className="panel liquid-topic" aria-labelledby="liquid-start-title">
              <h2 id="liquid-start-title">Start with one lookup</h2>
              <p>See how file ranges help Delta Lake decide what to read.</p>
              <Link className="btn btn-primary" to={THREE_FILE_CHALLENGE}>Try the three-file challenge</Link>
            </section>
          )}
          {!isThreeFileChallenge && questionPanel}
          {(active || personal) ? (
            <section className="panel liquid-topic" aria-labelledby="liquid-topic-title">
              <h2 id="liquid-topic-title" tabIndex={-1} ref={topicHeading}>{active?.title ?? personal?.title}</h2>
              {active && <>
                <nav className="liquid-stage-nav" aria-label="Learning stages">
                  {STAGE_LINKS.map((item) => <Link key={item.id} aria-current={stage === item.id ? 'page' : undefined}
                    to={locationFor(path, item.id, answerId, back)}>{item.label}</Link>)}
                </nav>
                <div key={`${active.id}:${stage}`}>
                  {stage === 'read' && <WalkthroughRead topic={active} background={
                    active.id === 'statistics' || active.id === 'why' ? undefined : locationFor(extendPath(path, 'statistics'))
                  } />}
                  {stage === 'recall' && <WalkthroughRecall topic={active} />}
                  {stage === 'reuse' && <WalkthroughReuse topic={active} />}
                </div>
              </>}
              {personal && <div className="liquid-personal" key={personal.id}>
                <p className="fine">Personal deep dive · AI-generated</p>
                <p>{personal.reading}</p>
                <CheckQuestion name={activityId(personal.id, 'read')} title="Read check" check={personal.check}
                  alreadyPassed={journey.evidence[activityId(personal.id, 'read')] === 1}
                  onResult={(correct) => { if (correct) record(activityId(personal.id, 'read'), 1) }} />
              </div>}
            </section>
          ) : null}
          {isThreeFileChallenge && questionPanel}
        </div>
        <aside className="liquid-aside">
          <BrainProgress progress={score} title="Walkthrough" />
          <nav id="liquid-topics" tabIndex={-1} className="panel liquid-map" aria-label="Liquid Clustering topics">
            <h2>Topics</h2>
            <ul className="liquid-links">
              {LIQUID_TOPICS.map((topic) => <li key={topic.id}><Link to={locationFor(extendPath(path, topic.id))}
                aria-current={active?.id === topic.id ? 'page' : undefined}>{topic.label}</Link></li>)}
            </ul>
            {journey.branches.length > 0 && (
              <details>
                <summary>Personal deep dives · {journey.branches.length}</summary>
                <ul className="liquid-links">
                  {journey.branches.map((branch) => {
                    const parents: string[] = []
                    let parent = branch.parentId
                    while (parent) {
                      parents.unshift(parent)
                      parent = journey.branches.find(({ id }) => id === parent)?.parentId ?? null
                    }
                    return <li key={branch.id}><Link to={locationFor([...parents, branch.id])}
                      aria-current={personal?.id === branch.id ? 'page' : undefined}>{branch.title}</Link>
                      {branch.parentId && <span className="liquid-dive">From {labelFor(branch.parentId)}</span>}
                    </li>
                  })}
                </ul>
              </details>
            )}
          </nav>
          {journey.trails.length > 0 && (
            <details className="panel liquid-map">
              <summary>Explored routes · {journey.trails.length}</summary>
              <ul className="liquid-links">
                {journey.trails.map((trail) => <li key={trail.join()}><Link to={locationFor(trail)}>{trail.map(labelFor).join(' → ')}</Link></li>)}
              </ul>
            </details>
          )}
          <Link to="/profile#journey">View routes and checkpoints in Profile</Link>
        </aside>
      </div>
    </main>
  )
}
