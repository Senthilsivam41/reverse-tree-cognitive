import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import type { TopicTree, TreeNode } from '../../shared/topicSchema'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { ancestorsIn, childrenIn, nodeIn, rootOf } from '../domain/graph'
import { CARD_H, CARD_W, layoutTree } from '../domain/layout'
import { pathEstimate, proseList, requirementGap, statusLabel, type TopicView } from '../domain/progress'
import { useRouteTopic, useTopicView } from '../state/derived'

export function TreeCanvas() {
  const { topicId, tree } = useRouteTopic()
  if (!tree) return <Navigate to="/" replace />
  return <TreeBody topicId={topicId} tree={tree} />
}

function TreeBody({ topicId, tree }: { topicId: string; tree: TopicTree }) {
  const navigate = useNavigate()
  const view = useTopicView(tree)
  const layout = useMemo(() => layoutTree(tree), [tree])
  const [focus, setFocus] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const root = rootOf(tree)
  const climbIds = useMemo(() => climbSet(tree, view.recommendedId, root.id), [tree, view.recommendedId, root.id])

  useEffect(() => {
    document.title = `${tree.title} tree · ReverseTree`
  }, [tree.title])

  function openNode(node: TreeNode) {
    const status = view.nodes[node.id]?.status
    if (status === 'locked') {
      const gap = requirementGap(tree, node, view)
      setNotice(gap.length > 0 ? `${node.title} opens after ${proseList(gap)}.` : `${node.title} is still locked.`)
      return
    }
    setNotice(null)
    navigate(`/t/${topicId}/learn/${node.id}${node.layer === 'root' ? '?stage=reuse' : ''}`)
  }

  const next = view.recommendedId ? nodeIn(tree, view.recommendedId) : null

  return (
    <main id="content" className="main">
      <header className="flowbar">
        <div>
          <Link to={`/t/${topicId}`}>Overview</Link>
          <h1>{tree.title}</h1>
        </div>
        <UnderstandingBar value={view.understanding} label={`${tree.title} understanding`} />
        <p className="step-label">
          Done {view.doneCount}/{view.total} · {pathEstimate(view.remainingMinutes, view.totalMinutes)}
        </p>
        <button className="btn btn-ghost" type="button" aria-pressed={focus} onClick={() => setFocus((current) => !current)}>
          {focus ? 'Show full tree' : 'Focus path'}
        </button>
      </header>
      {notice ? (
        <p className="notice" role="status">
          {notice}
        </p>
      ) : null}
      {next ? (
        <aside className="guide" aria-label="Suggested next step">
          <p>
            <strong>Next climb:</strong> {next.title}
          </p>
          <button className="btn btn-primary" type="button" onClick={() => openNode(next)}>
            Open {next.title}
          </button>
        </aside>
      ) : null}
      <div className="tree-scroll">
        <div className="tree-canvas" style={{ width: layout.width, height: layout.height }}>
          <svg className="tree-links" width={layout.width} height={layout.height} aria-hidden="true">
            <defs>
              <linearGradient id="climb-vein" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--heat)" />
                <stop offset="100%" stopColor="var(--vein)" />
              </linearGradient>
            </defs>
            {layout.links.map((link, index) => {
              const onClimb = climbIds.has(link.from) && climbIds.has(link.to) && link.kind === 'HAS_COMPONENT'
              return (
                <path
                  key={`${link.kind}:${link.from}:${link.to}`}
                  d={link.path}
                  className={[
                    'tree-link',
                    link.kind === 'REQUIRES_PRIMITIVE' ? 'is-requires' : '',
                    onClimb ? 'is-climb' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  style={onClimb ? { stroke: 'url(#climb-vein)' } : undefined}
                  strokeDashoffset={onClimb ? undefined : index % 3}
                />
              )
            })}
          </svg>
          {layout.nodes.map((placed, index) => {
            const node = nodeIn(tree, placed.id)
            if (!node) return null
            return (
              <div
                key={node.id}
                className="tree-card"
                style={{
                  left: placed.x,
                  top: placed.y,
                  width: CARD_W,
                  height: CARD_H,
                  animationDelay: `${Math.min(index, 12) * 35}ms`,
                }}
              >
                <NodeCard node={node} tree={tree} view={view} focus={focus} rootId={root.id} onOpen={openNode} />
              </div>
            )
          })}
        </div>
      </div>
      <MobileTree tree={tree} view={view} focus={focus} rootId={root.id} onOpen={openNode} />
      <p className="tip">{guidedTip(tree, view)}</p>
    </main>
  )
}

function NodeCard({
  node,
  tree,
  view,
  focus,
  rootId,
  onOpen,
}: {
  node: TreeNode
  tree: TopicTree
  view: TopicView
  focus: boolean
  rootId: string
  onOpen: (node: TreeNode) => void
}) {
  const status = view.nodes[node.id]?.status ?? 'locked'
  const hot = view.recommendedId === node.id
  const dim = focus && view.recommendedId !== null && !onFocusPath(tree, node.id, view.recommendedId, rootId)
  const gap = status === 'locked' ? requirementGap(tree, node, view) : []
  const className = ['node', node.layer === 'root' ? 'node-root' : '', hot ? 'is-hot' : '', dim ? 'is-dim' : '', `is-${status}`]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={className} type="button" onClick={() => onOpen(node)}>
      <span className="node-kicker">{node.layer}</span>
      <span className="node-title">{node.title}</span>
      <span className="node-sub">{node.subtitle}</span>
      <span className="badge">{statusLabel(status)}</span>
      {gap.length > 0 ? <span className="gap-line">Needs {proseList(gap)}</span> : null}
    </button>
  )
}

function MobileTree({
  tree,
  view,
  focus,
  rootId,
  onOpen,
}: {
  tree: TopicTree
  view: TopicView
  focus: boolean
  rootId: string
  onOpen: (node: TreeNode) => void
}) {
  const render = (id: string): ReactNode => {
    const node = nodeIn(tree, id)
    if (!node) return null
    return (
      <li key={id}>
        <NodeCard node={node} tree={tree} view={view} focus={focus} rootId={rootId} onOpen={onOpen} />
        <ul>{childrenIn(tree, id).map((child) => render(child.id))}</ul>
      </li>
    )
  }
  return <ul className="tree-mobile">{render(rootId)}</ul>
}

function climbSet(tree: TopicTree, recommendedId: string | null, rootId: string): Set<string> {
  const ids = new Set<string>([rootId])
  if (!recommendedId) return ids
  ids.add(recommendedId)
  for (const ancestor of ancestorsIn(tree, recommendedId)) ids.add(ancestor.id)
  return ids
}

function onFocusPath(tree: TopicTree, id: string, recommendedId: string, rootId: string): boolean {
  if (id === recommendedId || id === rootId) return true
  return ancestorsIn(tree, recommendedId).some((node) => node.id === id)
}

function guidedTip(tree: TopicTree, view: TopicView): string {
  const root = rootOf(tree)
  const rootStatus = view.nodes[root.id]?.status
  if (rootStatus === 'mastered') return `${tree.title} is mastered. Keep revising due items so the strength stays high.`
  if (rootStatus === 'available') return 'The branches are ready. Open the root and take the reuse challenge.'
  if (view.recommendedId) {
    const node = nodeIn(tree, view.recommendedId)
    return node ? `Vein glow marks the climb to ${node.title}.` : 'Keep climbing from the highlighted node.'
  }
  return 'Locked nodes name the primitives they still need.'
}
