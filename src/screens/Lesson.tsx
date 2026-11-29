import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import type { TopicTree, TreeNode } from '../../shared/topicSchema'
import { ApiError, generateLesson } from '../api/client'
import { AnalogyPanel } from '../components/AnalogyPanel'
import { CheckQuestion } from '../components/CheckQuestion'
import { NodeContextDiagram } from '../components/Diagrams'
import { RevisePanel } from '../components/RevisePanel'
import { ReusePanel } from '../components/ReusePanel'
import { SupportPane } from '../components/SupportPane'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { assertNever } from '../domain/assert'
import { nodeIn, parentIn, requirementsIn, withoutLessons } from '../domain/graph'
import { recordFor } from '../domain/mastery'
import { proseList } from '../domain/progress'
import { DIAGRAMS, SANDBOXES } from '../labs/registry'
import { useRouteTopic, useTopicView } from '../state/derived'
import { useMastery } from '../state/masteryStore'
import { useProfile } from '../state/profileStore'
import { useTopics } from '../state/topicsStore'

type Stage = 'read' | 'revise' | 'reuse'

function parseStage(value: string | null): Stage {
  if (value === 'revise' || value === 'reuse' || value === 'read') return value
  return 'read'
}

export function Lesson() {
  const { topicId, tree } = useRouteTopic()
  const { nodeId = '' } = useParams()
  if (!tree) return <Navigate to="/" replace />
  const node = nodeIn(tree, nodeId)
  if (!node) {
    return (
      <main id="content" className="main">
        <p>That node is not on this tree.</p>
        <Link to={`/t/${topicId}/tree`}>Back to the tree</Link>
      </main>
    )
  }
  return <LessonBody topicId={topicId} tree={tree} node={node} />
}

function LessonBody({ topicId, tree, node }: { topicId: string; tree: TopicTree; node: TreeNode }) {
  const [params, setParams] = useSearchParams()
  const stage = parseStage(params.get('stage'))
  const view = useTopicView(tree)
  const { knownTopics, representation, setRepresentation } = useProfile()
  const { saveLesson } = useTopics()
  const { records, markRead } = useMastery()
  const record = recordFor(records, node.primitiveKey)
  const status = view.nodes[node.id]?.status ?? 'locked'
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [retryToken, setRetryToken] = useState(0)
  const fetchGuard = useRef<string | null>(null)

  useEffect(() => {
    document.title = `${node.title} · ReverseTree`
  }, [node.title])

  useEffect(() => {
    if (node.lesson || tree.source === 'curated') return
    const key = `${tree.id}:${node.id}:${retryToken}`
    if (fetchGuard.current === key) return
    fetchGuard.current = key
    let cancelled = false
    setLoading(true)
    setError(null)
    void generateLesson(withoutLessons(tree), node.id, knownTopics)
      .then((lesson) => {
        if (!cancelled) saveLesson(topicId, node.id, lesson)
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof ApiError ? caught.message : 'Could not generate this lesson.')
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [knownTopics, node.id, node.lesson, retryToken, saveLesson, topicId, tree])

  const liveNode = nodeIn(tree, node.id) ?? node
  const lesson = liveNode.lesson

  if (status === 'locked') {
    const needs = requirementsIn(tree, node.id).map((item) => item.title)
    return (
      <main id="content" className="main">
        <header className="flowbar">
          <Link to={`/t/${topicId}/tree`}>Back to the tree</Link>
        </header>
        <h1 className="display">{node.title}</h1>
        <p className="lede">This opens after {proseList(needs)}.</p>
      </main>
    )
  }

  function setStage(next: Stage) {
    setParams({ stage: next }, { replace: true })
  }

  const Diagram = DIAGRAMS[node.primitiveKey]
  const Sandbox = SANDBOXES[node.primitiveKey]
  const parent = parentIn(tree, node.id)
  const diagram: ReactNode = Diagram ? (
    <Diagram />
  ) : (
    <NodeContextDiagram
      title={node.title}
      parent={parent?.title ?? null}
      requirements={requirementsIn(tree, node.id).map((item) => item.title)}
    />
  )

  return (
    <main id="content" className="main">
      <header className="flowbar">
        <Link to={`/t/${topicId}/tree`}>Back to the tree</Link>
        <div>
          <p className="eyebrow">
            {node.layer} · Bloom {lesson?.bloom ?? '…'}
          </p>
          <h1>{node.title}</h1>
        </div>
        <UnderstandingBar value={view.nodes[node.id]!.understanding} label={`${node.title} understanding`} />
        <RepresentationSwitch value={representation} onChange={setRepresentation} />
      </header>
      {record.skipped ? (
        <p className="notice">You skipped this from the diagnostic. Revise confirms it, and Reuse proves it.</p>
      ) : null}
      <div className="seg stage-switch" role="tablist" aria-label="Learning stage">
        {(['read', 'revise', 'reuse'] as const).map((item) => (
          <button
            key={item}
            className={stage === item ? 'seg-btn is-on' : 'seg-btn'}
            type="button"
            role="tab"
            aria-selected={stage === item}
            onClick={() => setStage(item)}
          >
            {item[0]!.toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>
      {loading ? <p className="notice">Writing the lesson…</p> : null}
      {error ? (
        <div className="feedback is-bad">
          <p>{error}</p>
          <button className="btn" type="button" onClick={() => setRetryToken((value) => value + 1)}>
            Retry
          </button>
        </div>
      ) : null}
      {!lesson && !loading && !error ? <p className="notice">This node has no lesson yet.</p> : null}
      {lesson ? (
        <StageBody
          stage={stage}
          topicId={topicId}
          tree={tree}
          node={liveNode}
          diagram={diagram}
          sandbox={Sandbox ? <Sandbox /> : null}
          onReadPass={() => {
            setStage('revise')
            markRead(node.primitiveKey)
          }}
        />
      ) : null}
    </main>
  )
}

function StageBody({
  stage,
  topicId,
  tree,
  node,
  diagram,
  sandbox,
  onReadPass,
}: {
  stage: Stage
  topicId: string
  tree: TopicTree
  node: TreeNode
  diagram: ReactNode
  sandbox: ReactNode
  onReadPass: () => void
}) {
  const lesson = node.lesson!
  const { records } = useMastery()
  const alreadyRead = recordFor(records, node.primitiveKey).read === 1

  switch (stage) {
    case 'read':
      return (
        <div className="lesson-grid">
          <div>
            <SupportPane
              topicId={topicId}
              nodeId={node.id}
              why={lesson.why}
              steps={lesson.steps}
              hints={lesson.hints}
              docs={lesson.docs}
              diagram={diagram}
            />
            <AnalogyPanel topicId={topicId} topicTitle={tree.title} node={node} />
          </div>
          <div className="practice">
            {sandbox}
            <CheckQuestion
              check={lesson.check}
              name={`${node.id}-read`}
              title="Read checkpoint"
              alreadyPassed={alreadyRead}
              onResult={(correct) => {
                if (correct) onReadPass()
              }}
            />
          </div>
        </div>
      )
    case 'revise':
      return <RevisePanel node={node} />
    case 'reuse':
      return <ReusePanel topicId={topicId} tree={tree} node={node} />
    default:
      return assertNever(stage)
  }
}

function RepresentationSwitch({
  value,
  onChange,
}: {
  value: 'text' | 'diagram' | 'audio'
  onChange: (value: 'text' | 'diagram' | 'audio') => void
}) {
  const modes = [
    { id: 'text' as const, label: 'Text' },
    { id: 'diagram' as const, label: 'Diagram' },
    { id: 'audio' as const, label: 'Audio' },
  ]
  return (
    <div className="seg" role="radiogroup" aria-label="How to read this concept">
      {modes.map((mode) => (
        <button
          key={mode.id}
          className={value === mode.id ? 'seg-btn is-on' : 'seg-btn'}
          type="button"
          role="radio"
          aria-checked={value === mode.id}
          onClick={() => onChange(mode.id)}
        >
          {mode.label}
        </button>
      ))}
    </div>
  )
}
