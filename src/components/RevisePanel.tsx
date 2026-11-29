import { useMemo, useState } from 'react'
import type { TreeNode } from '../../shared/topicSchema'
import { dueLabel, recordFor } from '../domain/mastery'
import { useMastery } from '../state/masteryStore'
import { CheckQuestion } from './CheckQuestion'

export function RevisePanel({ node }: { node: TreeNode }) {
  const lesson = node.lesson
  const { records, now, recordRecall } = useMastery()
  const record = recordFor(records, node.primitiveKey)
  const [index, setIndex] = useState(0)
  const [done, setDone] = useState(false)

  const check = useMemo(() => {
    if (!lesson || lesson.recall.length === 0) return null
    return lesson.recall[index % lesson.recall.length]!
  }, [lesson, index])

  if (!lesson || !check) {
    return <p className="notice">This node has no recall checks yet.</p>
  }

  return (
    <section className="revise" aria-label="Revise">
      <p className="fine">{dueLabel(record, now)}</p>
      {done ? (
        <div className="feedback is-good" role="status">
          <p>Recall recorded. Come back when the next review is due.</p>
          <button
            className="btn btn-ghost"
            type="button"
            onClick={() => {
              setDone(false)
              setIndex((value) => value + 1)
            }}
          >
            Try another prompt
          </button>
        </div>
      ) : (
        <CheckQuestion
          key={`${node.id}-${index}`}
          check={check}
          name={`${node.id}-recall-${index}`}
          title="Recall check"
          onResult={(correct) => {
            recordRecall(node.primitiveKey, correct)
            if (correct) setDone(true)
          }}
        />
      )}
    </section>
  )
}
