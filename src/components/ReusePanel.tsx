import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { FreeformTask, ReuseTask, TopicTree, TreeNode } from '../../shared/topicSchema'
import { ApiError, gradeAnswer } from '../api/client'
import { assertNever } from '../domain/assert'
import { nodeByPrimitive } from '../domain/graph'
import { REUSE_PASS, recordFor } from '../domain/mastery'
import { REUSE_LABS } from '../labs/registry'
import { useMastery } from '../state/masteryStore'
import { CheckQuestion } from './CheckQuestion'

export function ReusePanel({ topicId, tree, node }: { topicId: string; tree: TopicTree; node: TreeNode }) {
  const lesson = node.lesson
  const { records, recordReuse } = useMastery()
  const best = recordFor(records, node.primitiveKey).reuse

  if (!lesson) return <p className="notice">This node has no reuse task yet.</p>

  return (
    <section className="reuse" aria-label="Reuse">
      <ReuseBody
        topicId={topicId}
        tree={tree}
        node={node}
        task={lesson.reuse}
        best={best}
        onScore={(score) => recordReuse(node.primitiveKey, score)}
      />
    </section>
  )
}

function ReuseBody({
  topicId,
  tree,
  node,
  task,
  best,
  onScore,
}: {
  topicId: string
  tree: TopicTree
  node: TreeNode
  task: ReuseTask
  best: number
  onScore: (score: number) => void
}) {
  switch (task.kind) {
    case 'choice':
      return (
        <CheckQuestion
          check={task.check}
          name={`${node.id}-reuse`}
          title="Reuse"
          alreadyPassed={best >= REUSE_PASS}
          onResult={(correct) => onScore(correct ? 1 : 0)}
        />
      )
    case 'freeform':
      return <FreeformReuse topicId={topicId} tree={tree} task={task} best={best} onScore={onScore} />
    case 'lab': {
      const Lab = REUSE_LABS[task.labKey]
      if (!Lab) return <p className="notice">This lab is not available yet.</p>
      return <Lab topicId={topicId} node={node} prompt={task.prompt} best={best} onScore={onScore} />
    }
    default:
      return assertNever(task)
  }
}

function FreeformReuse({
  topicId,
  tree,
  task,
  best,
  onScore,
}: {
  topicId: string
  tree: TopicTree
  task: FreeformTask
  best: number
  onScore: (score: number) => void
}) {
  const [answer, setAnswer] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(best >= REUSE_PASS ? 'You already passed this reuse task.' : null)
  const [missing, setMissing] = useState<string[]>([])
  const [selfChecks, setSelfChecks] = useState<boolean[]>(() => task.rubric.map(() => false))
  const [selfMode, setSelfMode] = useState(false)

  async function submit() {
    if (!answer.trim()) return
    setLoading(true)
    setError(null)
    try {
      const grade = await gradeAnswer(task, answer.trim())
      onScore(grade.score)
      setFeedback(grade.feedback)
      setMissing(grade.missingPrimitiveKeys)
      setSelfMode(false)
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 503 || caught.status === 0)) {
        setSelfMode(true)
        setError('Automatic grading is offline. Check the rubric yourself.')
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Could not grade that answer.')
      }
    } finally {
      setLoading(false)
    }
  }

  function submitSelf() {
    const score = selfChecks.filter(Boolean).length / Math.max(1, task.rubric.length)
    onScore(score)
    setFeedback(score >= REUSE_PASS ? 'Self-check passed.' : 'Self-check recorded. Fill the gaps below and try again.')
    setMissing(score >= REUSE_PASS ? [] : task.relatedPrimitiveKeys)
  }

  return (
    <div>
      <h2>Reuse</h2>
      <p>{task.prompt}</p>
      <label className="field">
        Your answer
        <textarea value={answer} rows={6} maxLength={4000} onChange={(event) => setAnswer(event.target.value)} />
      </label>
      <button className="btn btn-primary" type="button" onClick={submit} disabled={!answer.trim() || loading}>
        {loading ? 'Grading…' : 'Submit'}
      </button>
      {error ? <p className="feedback is-bad">{error}</p> : null}
      {selfMode ? (
        <fieldset className="choice-set">
          <legend>Rubric self-check</legend>
          {task.rubric.map((point, index) => (
            <label key={point} className={selfChecks[index] ? 'choice is-selected' : 'choice'}>
              <input
                type="checkbox"
                checked={selfChecks[index] ?? false}
                onChange={() =>
                  setSelfChecks((current) => current.map((value, item) => (item === index ? !value : value)))
                }
              />
              <span>{point}</span>
            </label>
          ))}
          <button className="btn" type="button" onClick={submitSelf}>
            Record self-check
          </button>
        </fieldset>
      ) : null}
      {feedback ? (
        <p className={best >= REUSE_PASS || feedback.includes('passed') ? 'feedback is-good' : 'feedback is-bad'}>
          {feedback}
        </p>
      ) : null}
      {missing.length > 0 ? (
        <ul className="result-list">
          {missing.map((key) => {
            const target = nodeByPrimitive(tree, key)
            return (
              <li key={key}>
                {target ? <Link to={`/t/${topicId}/learn/${target.id}`}>Review {target.title}</Link> : key}
              </li>
            )
          })}
        </ul>
      ) : null}
    </div>
  )
}
