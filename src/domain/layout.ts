import type { EdgeKind, TopicTree } from '../../shared/topicSchema'
import { childrenIn, rootOf } from './graph'

export const CARD_W = 228
export const CARD_H = 132
const GAP_X = 28
const GAP_Y = 78

export type PlacedNode = { id: string; x: number; y: number }
export type PlacedLink = { from: string; to: string; kind: EdgeKind; path: string }
export type TreeLayout = { nodes: PlacedNode[]; links: PlacedLink[]; width: number; height: number }

export function layoutTree(tree: TopicTree): TreeLayout {
  const placed = new Map<string, PlacedNode>()
  let slot = 0
  let maxDepth = 0

  const place = (id: string, depth: number): PlacedNode => {
    const existing = placed.get(id)
    if (existing) return existing
    maxDepth = Math.max(maxDepth, depth)
    const y = depth * (CARD_H + GAP_Y)
    const children = childrenIn(tree, id).filter((child) => !placed.has(child.id))
    let x: number
    if (children.length === 0) {
      x = slot * (CARD_W + GAP_X)
      slot += 1
    } else {
      const childNodes = children.map((child) => place(child.id, depth + 1))
      x = (childNodes[0]!.x + childNodes[childNodes.length - 1]!.x) / 2
    }
    const node = { id, x, y }
    placed.set(id, node)
    return node
  }

  place(rootOf(tree).id, 0)
  for (const node of tree.nodes) place(node.id, maxDepth)

  const components = new Set(
    tree.edges.filter((edge) => edge.kind === 'HAS_COMPONENT').map((edge) => `${edge.from}>${edge.to}`),
  )
  const links: PlacedLink[] = []
  for (const edge of tree.edges) {
    const from = placed.get(edge.from)
    const to = placed.get(edge.to)
    if (!from || !to) continue
    if (edge.kind === 'REQUIRES_PRIMITIVE' && components.has(`${edge.from}>${edge.to}`)) continue
    const x1 = from.x + CARD_W / 2
    const y1 = from.y + CARD_H
    const x2 = to.x + CARD_W / 2
    const y2 = to.y
    const midY = y1 + (y2 - y1) * 0.45
    const path =
      edge.kind === 'HAS_COMPONENT'
        ? `M${x1} ${y1} C${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
        : `M${x1} ${y1} C${x1 + (x2 - x1) * 0.2} ${y1 + GAP_Y * 0.7}, ${x2 - (x2 - x1) * 0.2} ${y2 - GAP_Y * 0.7}, ${x2} ${y2}`
    links.push({ from: edge.from, to: edge.to, kind: edge.kind, path })
  }

  const nodes = [...placed.values()]
  return {
    nodes,
    links,
    width: Math.max(CARD_W, slot * (CARD_W + GAP_X) - GAP_X),
    height: (maxDepth + 1) * (CARD_H + GAP_Y) - GAP_Y,
  }
}
