import type { Edge, TopicTree } from './topicSchema'

type TreeShape = Pick<TopicTree, 'nodes' | 'edges' | 'diagnostic'>

export type TreeCheck = { ok: true } | { ok: false; errors: string[] }

export function validateTree(tree: TreeShape): TreeCheck {
  const errors: string[] = []
  const ids = new Set<string>()
  const keys = new Set<string>()

  for (const node of tree.nodes) {
    if (ids.has(node.id)) errors.push(`Duplicate node id "${node.id}"`)
    ids.add(node.id)
    if (keys.has(node.primitiveKey)) errors.push(`Duplicate primitiveKey "${node.primitiveKey}"`)
    keys.add(node.primitiveKey)
  }

  const roots = tree.nodes.filter((node) => node.layer === 'root')
  if (roots.length !== 1) errors.push(`Expected exactly one root, found ${roots.length}`)

  const seen = new Set<string>()
  for (const edge of tree.edges) {
    if (!ids.has(edge.from)) errors.push(`Edge from unknown node "${edge.from}"`)
    if (!ids.has(edge.to)) errors.push(`Edge to unknown node "${edge.to}"`)
    if (edge.from === edge.to) errors.push(`Self edge on "${edge.from}"`)
    const signature = `${edge.kind}:${edge.from}:${edge.to}`
    if (seen.has(signature)) errors.push(`Duplicate edge ${signature}`)
    seen.add(signature)
  }
  if (errors.length > 0) return { ok: false, errors }

  const children = new Map<string, string[]>()
  const parentCount = new Map<string, number>()
  for (const edge of tree.edges) {
    if (edge.kind !== 'HAS_COMPONENT') continue
    children.set(edge.from, [...(children.get(edge.from) ?? []), edge.to])
    parentCount.set(edge.to, (parentCount.get(edge.to) ?? 0) + 1)
  }

  for (const node of tree.nodes) {
    const parents = parentCount.get(node.id) ?? 0
    const childCount = children.get(node.id)?.length ?? 0
    if (node.layer === 'root' && parents > 0) errors.push(`Root "${node.id}" has a parent`)
    if (node.layer !== 'root' && parents !== 1) {
      errors.push(`"${node.id}" needs exactly one HAS_COMPONENT parent, found ${parents}`)
    }
    if (node.layer === 'leaf' && childCount > 0) errors.push(`Leaf "${node.id}" has components`)
    if (node.layer === 'branch' && childCount === 0) errors.push(`Branch "${node.id}" has no components`)
  }

  const root = roots[0]
  if (root) {
    const reached = new Set<string>([root.id])
    const queue = [root.id]
    while (queue.length > 0) {
      const current = queue.shift()!
      for (const child of children.get(current) ?? []) {
        if (!reached.has(child)) {
          reached.add(child)
          queue.push(child)
        }
      }
    }
    for (const node of tree.nodes) {
      if (!reached.has(node.id)) errors.push(`"${node.id}" has no path to the root`)
    }
  }

  if (hasCycle(tree.nodes.map((node) => node.id), tree.edges)) errors.push('Edges form a cycle')

  for (const question of tree.diagnostic) {
    if (question.mapsTo !== null && !ids.has(question.mapsTo)) {
      errors.push(`Diagnostic "${question.id}" maps to unknown node "${question.mapsTo}"`)
    }
  }

  return errors.length > 0 ? { ok: false, errors } : { ok: true }
}

function hasCycle(ids: readonly string[], edges: readonly Edge[]): boolean {
  const out = new Map<string, string[]>()
  for (const edge of edges) out.set(edge.from, [...(out.get(edge.from) ?? []), edge.to])
  const state = new Map<string, 'visiting' | 'done'>()

  const visit = (id: string): boolean => {
    const mark = state.get(id)
    if (mark === 'visiting') return true
    if (mark === 'done') return false
    state.set(id, 'visiting')
    for (const next of out.get(id) ?? []) {
      if (visit(next)) return true
    }
    state.set(id, 'done')
    return false
  }

  return ids.some((id) => visit(id))
}

export function withImpliedRequirements<T extends TreeShape>(tree: T): T {
  const explicit = new Set(
    tree.edges.filter((edge) => edge.kind === 'REQUIRES_PRIMITIVE').map((edge) => edge.from),
  )
  const implied: Edge[] = tree.edges
    .filter((edge) => edge.kind === 'HAS_COMPONENT' && !explicit.has(edge.from))
    .map((edge) => ({ from: edge.from, to: edge.to, kind: 'REQUIRES_PRIMITIVE' }))
  return implied.length === 0 ? tree : { ...tree, edges: [...tree.edges, ...implied] }
}
