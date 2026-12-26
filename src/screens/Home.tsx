import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ApiError, generateTopic, isGenerationAvailable } from '../api/client'
import { TreeAura } from '../components/TreeAura'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { deriveTopicView, pathEstimate } from '../domain/progress'
import { THREE_FILE_CHALLENGE } from '../features/liquid-clustering/routes'
import { WalkthroughCard } from '../features/liquid-clustering/WalkthroughCard'
import { useMastery } from '../state/masteryStore'
import { useTopics } from '../state/topicsStore'
import { CURATED_TOPICS } from '../topics/registry'

const STAGES = ['Framing the problem…', 'Finding components…', 'Anchoring primitives…'] as const

export function Home() {
  const navigate = useNavigate()
  const { trees, metaFor, saveTree, removeTopic, touch } = useTopics()
  const { records, now } = useMastery()
  const [topic, setTopic] = useState('')
  const [loading, setLoading] = useState(false)
  const [stage, setStage] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [generationAvailable, setGenerationAvailable] = useState<boolean>()

  useEffect(() => {
    document.title = 'ReverseTree'
    const controller = new AbortController()
    void isGenerationAvailable(controller.signal).then(
      (available) => { if (!controller.signal.aborted) setGenerationAvailable(available) },
      () => { if (!controller.signal.aborted) setGenerationAvailable(false) },
    )
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!loading) return
    const timer = window.setInterval(() => setStage((current) => (current + 1) % STAGES.length), 2200)
    return () => window.clearInterval(timer)
  }, [loading])

  const continues = useMemo(
    () =>
      trees
        .map((tree) => ({ tree, meta: metaFor(tree.id), view: deriveTopicView(tree, records, now) }))
        .filter((item) => item.meta.entry !== 'new' || item.meta.lastOpenedAt > 0 || item.tree.source === 'generated')
        .sort((left, right) => right.meta.lastOpenedAt - left.meta.lastOpenedAt),
    [trees, metaFor, records, now],
  )

  async function create() {
    const value = topic.trim()
    if (!value || loading || !generationAvailable) return
    setLoading(true)
    setStage(0)
    setError(null)
    try {
      const tree = await generateTopic(value)
      saveTree(tree)
      touch(tree.id)
      navigate(`/t/${tree.id}`)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Generation failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main id="content" className="main">
      <section className="home-hero" aria-label="Reverse tree introduction">
        <div className="home-hero-copy">
          <h1 className="display">Learn by solving a problem</h1>
          <p className="lede">Start with three data files. Predict which ones a customer lookup can skip.</p>
          <Link className="btn btn-primary" to={THREE_FILE_CHALLENGE}>Try the three-file challenge</Link>
        </div>
        <div className="home-visual" aria-hidden="true">
          <TreeAura />
        </div>
      </section>
      {generationAvailable === false && <p className="fine">AI topic generation is currently unavailable.</p>}
      {generationAvailable && <form
        className="home-form"
        onSubmit={(event) => {
          event.preventDefault()
          void create()
        }}
      >
        <label className="field">
          Topic
          <input
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            placeholder="Apache Kafka, Raft, Postgres MVCC…"
            maxLength={120}
            disabled={loading}
          />
        </label>
        <button className="btn" type="submit" disabled={!topic.trim() || loading}>
          {loading ? 'Generating…' : 'Build a reverse tree'}
        </button>
      </form>}
      {loading ? <p className="notice" role="status">{STAGES[stage]}</p> : null}
      {error ? (
        <div className="feedback is-bad" role="alert">
          <p>{error}</p>
          <button className="btn" type="button" onClick={() => void create()}>
            Retry
          </button>
        </div>
      ) : null}

      <section className="home-section">
        <h2>Curated</h2>
        <div className="card-grid">
          <WalkthroughCard heading="h3" />
          {CURATED_TOPICS.map((tree) => {
            const view = deriveTopicView(tree, records, now)
            return (
              <article className="explore-card" key={tree.id}>
                <p className="eyebrow">Curated</p>
                <h3>{tree.title}</h3>
                <p>{tree.hook}</p>
                <UnderstandingBar value={view.understanding} label={`${tree.title} understanding`} />
                <p className="fine">{pathEstimate(view.remainingMinutes, view.totalMinutes)}</p>
                <Link className="btn btn-primary" to={`/t/${tree.id}`} onClick={() => touch(tree.id)}>
                  Open {tree.title}
                </Link>
              </article>
            )
          })}
        </div>
      </section>

      {continues.length > 0 ? (
        <section className="home-section">
          <h2>Continue</h2>
          <div className="card-grid">
            {continues.map(({ tree, view }) => (
              <article className="explore-card" key={`continue-${tree.id}`}>
                <p className="eyebrow">{tree.source === 'curated' ? 'Curated' : 'Generated'}</p>
                <h3>{tree.title}</h3>
                <UnderstandingBar value={view.understanding} label={`${tree.title} understanding`} />
                <div className="actions">
                  <Link className="btn btn-primary" to={`/t/${tree.id}/tree`} onClick={() => touch(tree.id)}>
                    Continue
                  </Link>
                  {tree.source === 'generated' ? (
                    <button className="btn btn-ghost" type="button" onClick={() => removeTopic(tree.id)}>
                      Remove
                    </button>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  )
}
