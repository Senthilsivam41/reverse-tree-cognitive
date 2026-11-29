import { useEffect } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { TopicTree } from '../../shared/topicSchema'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { pathEstimate } from '../domain/progress'
import { FRAMING_FIGURES } from '../labs/registry'
import { useRouteTopic, useTopicView } from '../state/derived'
import { useTopics } from '../state/topicsStore'

export function Framing() {
  const { topicId, tree } = useRouteTopic()
  if (!tree) return <Navigate to="/" replace />
  return <FramingBody topicId={topicId} tree={tree} />
}

function FramingBody({ topicId, tree }: { topicId: string; tree: TopicTree }) {
  const navigate = useNavigate()
  const view = useTopicView(tree)
  const { metaFor, setEntry, touch } = useTopics()
  const meta = metaFor(topicId)
  const Figure = tree.figureKey ? FRAMING_FIGURES[tree.figureKey] : undefined

  useEffect(() => {
    document.title = `${tree.title} · ReverseTree`
    touch(topicId)
  }, [tree.title, topicId, touch])

  return (
    <main id="content" className="main">
      <p className="eyebrow">Target system</p>
      <h1 className="display">{tree.title}</h1>
      <p className="lede">{tree.hook}</p>
      <UnderstandingBar value={view.understanding} label={`${tree.title} understanding`} />
      <div className="grid-2">
        <section className="panel">
          <h2>The problem</h2>
          {Figure ? <Figure /> : null}
          <p>{tree.problem}</p>
        </section>
        <section className="panel">
          <h2>What you will master</h2>
          <ul className="objectives">
            {tree.objectives.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="fine">Estimated path: {pathEstimate(view.remainingMinutes, view.totalMinutes)}</p>
        </section>
      </div>
      <div className="actions">
        {meta.entry === 'new' ? (
          <>
            <Link className="btn btn-primary" to={`/t/${topicId}/diagnostic`}>
              Take the 3-minute diagnostic
            </Link>
            <button
              className="btn btn-ghost"
              type="button"
              onClick={() => {
                setEntry(topicId, 'skipped')
                navigate(`/t/${topicId}/tree`)
              }}
            >
              Skip to the full tree
            </button>
          </>
        ) : (
          <>
            <Link className="btn btn-primary" to={`/t/${topicId}/tree`}>
              Open your tree
            </Link>
            <Link className="btn btn-ghost" to={`/t/${topicId}/diagnostic`}>
              Retake the diagnostic
            </Link>
          </>
        )}
      </div>
    </main>
  )
}
