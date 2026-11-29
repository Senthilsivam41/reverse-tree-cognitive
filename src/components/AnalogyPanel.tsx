import { useState } from 'react'
import type { Analogy, TreeNode } from '../../shared/topicSchema'
import { ApiError, generateAnalogy } from '../api/client'
import { curatedAnalogies } from '../topics/registry'
import { useProfile } from '../state/profileStore'
import { analogyKey, useTopics } from '../state/topicsStore'

export function AnalogyPanel({ topicId, topicTitle, node }: { topicId: string; topicTitle: string; node: TreeNode }) {
  const { knownTopics } = useProfile()
  const { metaFor, saveAnalogy, setNote } = useTopics()
  const meta = metaFor(topicId)
  const curated = curatedAnalogies(topicId, node.id)
  const [picked, setPicked] = useState(knownTopics[0] ?? curated[0]?.fromTopic ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shown, setShown] = useState<Analogy | null>(
    curated[0] ?? meta.analogies[analogyKey(node.id, picked)] ?? null,
  )
  const [draft, setDraft] = useState(meta.notes[node.id] ?? '')

  async function explain() {
    if (!picked.trim()) return
    const cached = meta.analogies[analogyKey(node.id, picked)] ?? curated.find((item) => item.fromTopic === picked)
    if (cached) {
      setShown(cached)
      setError(null)
      return
    }
    setLoading(true)
    setError(null)
    try {
      const analogy = await generateAnalogy(topicTitle, { title: node.title, why: node.lesson?.why }, [picked])
      saveAnalogy(topicId, node.id, analogy)
      setShown(analogy)
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not generate an analogy.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="analogy" aria-label="Explain it like">
      <h2>Explain it like…</h2>
      <p className="fine">Pick something you already know. The mapping shows where the analogy holds and where it breaks.</p>
      <div className="chip-row" role="list">
        {[...new Set([...knownTopics, ...curated.map((item) => item.fromTopic)])].map((topic) => (
          <button
            key={topic}
            className={picked === topic ? 'chip is-on' : 'chip'}
            type="button"
            role="listitem"
            onClick={() => setPicked(topic)}
          >
            {topic}
          </button>
        ))}
      </div>
      <label className="field">
        Or type one
        <input value={picked} onChange={(event) => setPicked(event.target.value)} maxLength={80} />
      </label>
      <button className="btn" type="button" onClick={explain} disabled={!picked.trim() || loading}>
        {loading ? 'Mapping…' : 'Show the analogy'}
      </button>
      {error ? <p className="feedback is-bad">{error}</p> : null}
      {shown ? (
        <div className="analogy-card">
          <p className="eyebrow">Like {shown.fromTopic}</p>
          <ul>
            {shown.mapping.map((pair) => (
              <li key={`${pair.familiar}-${pair.concept}`}>
                <strong>{pair.familiar}</strong> → {pair.concept}
              </li>
            ))}
          </ul>
          <p>
            <strong>Where it breaks:</strong> {shown.breaksWhere}
          </p>
        </div>
      ) : null}
      <label className="field">
        Your own analogy
        <textarea
          value={draft}
          rows={3}
          maxLength={4000}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => setNote(topicId, node.id, draft)}
          placeholder="Write the mapping in your own words."
        />
      </label>
    </section>
  )
}
