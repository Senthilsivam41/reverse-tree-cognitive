import type { TopicTree, TreeNode } from '../../shared/topicSchema'
import { assertNever } from './assert'
import { depthIn, requirementsIn, rootOf } from './graph'
import { isDone, isDue, isMastered, recordFor, understandingOf, type PrimitiveRecord, type Understanding } from './mastery'

export type NodeStatus = 'locked' | 'todo' | 'recommended' | 'in_progress' | 'mastered' | 'skipped' | 'available'

export type NodeView = {
  status: NodeStatus
  understanding: Understanding
  done: boolean
  due: boolean
}

export type TopicView = {
  nodes: Record<string, NodeView>
  recommendedId: string | null
  understanding: Understanding
  doneCount: number
  total: number
  dueCount: number
  remainingMinutes: number
  totalMinutes: number
}

export type Records = Readonly<Record<string, PrimitiveRecord>>

export function deriveTopicView(tree: TopicTree, records: Records, now: number): TopicView {
  const nodes: Record<string, NodeView> = {}
  const rootId = rootOf(tree).id

  for (const node of tree.nodes) {
    const record = recordFor(records, node.primitiveKey)
    const unlocked = requirementsIn(tree, node.id).every((requirement) =>
      isDone(recordFor(records, requirement.primitiveKey)),
    )
    let status: NodeStatus
    if (isMastered(record)) status = 'mastered'
    else if (record.skipped) status = 'skipped'
    else if (!unlocked) status = 'locked'
    else if (record.read === 1 || record.reuse > 0) status = 'in_progress'
    else if (node.id === rootId) status = 'available'
    else status = 'todo'

    nodes[node.id] = {
      status,
      understanding: understandingOf(record, now),
      done: isDone(record),
      due: isDue(record, now),
    }
  }

  const climbOrder = [...tree.nodes].sort((left, right) => depthIn(tree, right.id) - depthIn(tree, left.id))
  const next =
    climbOrder.find((node) => nodes[node.id]!.status === 'todo') ??
    climbOrder.find((node) => nodes[node.id]!.status === 'in_progress' && !nodes[node.id]!.done) ??
    climbOrder.find((node) => nodes[node.id]!.status === 'available') ??
    null
  if (next && nodes[next.id]!.status === 'todo') nodes[next.id]!.status = 'recommended'

  const totalMinutes = tree.nodes.reduce((sum, node) => sum + node.minutes, 0)
  const weighted = (pick: (value: Understanding) => number) =>
    totalMinutes === 0
      ? 0
      : tree.nodes.reduce((sum, node) => sum + pick(nodes[node.id]!.understanding) * node.minutes, 0) / totalMinutes
  const read = weighted((value) => value.read)
  const revise = weighted((value) => value.revise)
  const reuse = weighted((value) => value.reuse)

  return {
    nodes,
    recommendedId: next?.id ?? null,
    understanding: { read, revise, reuse, total: (read + revise + reuse) / 3 },
    doneCount: tree.nodes.filter((node) => nodes[node.id]!.done).length,
    total: tree.nodes.length,
    dueCount: tree.nodes.filter((node) => nodes[node.id]!.due).length,
    remainingMinutes: tree.nodes
      .filter((node) => !nodes[node.id]!.done)
      .reduce((sum, node) => sum + node.minutes, 0),
    totalMinutes,
  }
}

export function statusLabel(status: NodeStatus): string {
  switch (status) {
    case 'locked':
      return 'Locked'
    case 'todo':
      return 'To do'
    case 'recommended':
      return 'Recommended'
    case 'in_progress':
      return 'In progress'
    case 'mastered':
      return 'Mastered'
    case 'skipped':
      return 'Skipped · confirm in Revise'
    case 'available':
      return 'Open'
    default:
      return assertNever(status)
  }
}

export function percent(value: number): number {
  return Math.round(value * 100)
}

export function pathEstimate(remainingMinutes: number, totalMinutes: number): string {
  if (remainingMinutes <= 0) return 'Path complete'
  const hours = remainingMinutes / 60
  const low = Math.max(1, Math.floor(hours))
  const high = Math.max(low, Math.ceil(hours))
  const span = low === high ? `About ${low} hr` : `About ${low}–${high} hr`
  return remainingMinutes === totalMinutes ? `${span} · adapts to your baseline` : `${span} left`
}

export function proseList(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

export type DueItem = { tree: TopicTree; node: TreeNode; record: PrimitiveRecord }

export function collectDue(trees: readonly TopicTree[], records: Records, now: number): DueItem[] {
  const seen = new Set<string>()
  const items: DueItem[] = []
  for (const tree of trees) {
    for (const node of tree.nodes) {
      if (seen.has(node.primitiveKey)) continue
      const record = recordFor(records, node.primitiveKey)
      if (!isDue(record, now)) continue
      seen.add(node.primitiveKey)
      items.push({ tree, node, record })
    }
  }
  return items.sort((left, right) => (left.record.dueAt ?? 0) - (right.record.dueAt ?? 0))
}

export function requirementGap(tree: TopicTree, node: TreeNode, view: TopicView): string[] {
  return requirementsIn(tree, node.id)
    .filter((requirement) => !view.nodes[requirement.id]?.done)
    .map((requirement) => requirement.title)
}
