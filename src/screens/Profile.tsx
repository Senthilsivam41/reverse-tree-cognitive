import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { dueLabel, understandingOf } from '../domain/mastery'
import { JourneyEvidence } from '../features/liquid-clustering/JourneyEvidence'
import { useLiquidJourney } from '../features/liquid-clustering/journeyStore'
import { useMastery } from '../state/masteryStore'
import { useProfile } from '../state/profileStore'
import { useTopics } from '../state/topicsStore'

export function Profile() {
  const { knownTopics, setKnownTopics, resetGoals } = useProfile()
  const { reset: resetJourney } = useLiquidJourney()
  const { records, now, resetMastery } = useMastery()
  const { trees, resetProgress } = useTopics()
  const [draft, setDraft] = useState(knownTopics.join(', '))
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    document.title = 'Profile · ReverseTree'
  }, [])

  const library = useMemo(() => {
    const titles = new Map<string, string>()
    for (const tree of trees) {
      for (const node of tree.nodes) {
        if (!titles.has(node.primitiveKey)) titles.set(node.primitiveKey, node.title)
      }
    }
    return Object.entries(records)
      .map(([key, record]) => ({
        key,
        title: titles.get(key) ?? key,
        record,
        understanding: understandingOf(record, now),
      }))
      .sort((left, right) => right.understanding.total - left.understanding.total)
  }, [records, trees, now])

  return (
    <main id="content" className="main">
      <h1 className="display">Profile</h1>
      <p className="lede">Progress stays in this browser. Known topics power the “Explain it like…” panel.</p>

      <JourneyEvidence />

      <section className="panel">
        <h2>Known topics</h2>
        <label className="field">
          Comma-separated list
          <textarea
            value={draft}
            rows={3}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={() =>
              setKnownTopics(
                draft
                  .split(',')
                  .map((item) => item.trim())
                  .filter(Boolean),
              )
            }
          />
        </label>
        <div className="chip-row">
          {knownTopics.map((topic) => (
            <span className="chip is-on" key={topic}>
              {topic}
            </span>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2>Primitive library</h2>
        {library.length === 0 ? (
          <p>No primitives recorded yet. Finish a Read checkpoint to start the library.</p>
        ) : (
          <ul className="portfolio-list">
            {library.map((item) => (
              <li key={item.key}>
                <div>
                  <strong>{item.title}</strong>
                  <span className="fine">{item.key}</span>
                  <span className="fine">{dueLabel(item.record, now)}</span>
                  <UnderstandingBar value={item.understanding} label={`${item.title} understanding`} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <h2>Danger zone</h2>
        <button
          className="btn btn-ghost"
          type="button"
          onClick={() => {
            if (!confirm) {
              setConfirm(true)
              return
            }
            resetMastery()
            resetProgress()
            resetJourney()
            resetGoals()
            setConfirm(false)
          }}
        >
          {confirm ? 'Confirm reset of all progress' : 'Reset all progress'}
        </button>
        <p className="fine">
          <Link to="/">Back home</Link>
        </p>
      </section>
    </main>
  )
}
