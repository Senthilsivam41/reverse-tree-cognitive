import { useState } from 'react'
import { Link } from 'react-router-dom'
import { assessSchema, STARTER_SCHEMA, type SchemaVerdict } from '../domain/schemaCheck'
import { useTopics } from '../state/topicsStore'
import type { ReuseLabProps } from './types'

const BUCKET_HINT =
  'Add a time bucket to the partition key so one channel does not grow as a single token range. A shape that matches this read is PRIMARY KEY ((channel_id, bucket), message_id) with CLUSTERING ORDER BY (message_id DESC).'

export function SchemaLab({ topicId, node, prompt, best, onScore }: ReuseLabProps) {
  const { metaFor, setDraft } = useTopics()
  const draft = metaFor(topicId).drafts[node.id] ?? STARTER_SCHEMA
  const [verdict, setVerdict] = useState<SchemaVerdict | null>(null)
  const [hint, setHint] = useState(false)
  const doc = node.lesson?.docs[0]

  function check() {
    const next = assessSchema(draft)
    setVerdict(next)
    onScore(next.ok ? 1 : 0)
  }

  return (
    <section className="sandbox" aria-label="Schema design task">
      <h2>Discord-scale chat schema</h2>
      <p>{prompt}</p>
      {best >= 1 && !verdict ? <p className="fine">You have already passed this task. Try another shape if you like.</p> : null}
      <label className="schema-label" htmlFor="schema">
        Your schema
      </label>
      <textarea
        id="schema"
        className="schema"
        spellCheck={false}
        value={draft}
        aria-invalid={verdict !== null && !verdict.ok}
        onChange={(event) => {
          setDraft(topicId, node.id, event.target.value)
          setVerdict(null)
        }}
      />
      <div className="actions">
        <button className="btn btn-primary" type="button" onClick={check}>
          Check schema
        </button>
      </div>
      {verdict && !verdict.ok ? (
        <div className="feedback is-bad" role="status">
          <h3>{verdict.title}</h3>
          <p>{verdict.body}</p>
          <div className="actions">
            {verdict.reviewNodeId ? (
              <Link className="btn" to={`/t/${topicId}/learn/${verdict.reviewNodeId}`}>
                Review consistent hashing
              </Link>
            ) : null}
            <button className="btn btn-ghost" type="button" onClick={() => setHint(true)}>
              Show the time-bucketing hint
            </button>
          </div>
          {hint ? <p>{BUCKET_HINT}</p> : null}
        </div>
      ) : null}
      {verdict?.ok ? (
        <div className="feedback is-good" role="status">
          <h3>The partition is bounded</h3>
          <p>{verdict.detail}</p>
          {doc ? (
            <p>
              <a href={doc.href} target="_blank" rel="noreferrer">
                {doc.label}
              </a>
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  )
}
