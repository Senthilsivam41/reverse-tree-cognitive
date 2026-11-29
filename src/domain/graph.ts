import type { TopicTree, TreeNode } from '../../shared/topicSchema'

export function rootOf(tree: TopicTree): TreeNode {
  const root = tree.nodes.find((node) => node.layer === 'root')
  if (!root) throw new Error(`Topic "${tree.id}" has no root`)
  return root
}

export function nodeIn(tree: TopicTree, id: string): TreeNode | undefined {
  return tree.nodes.find((node) => node.id === id)
}

export function nodeByPrimitive(tree: TopicTree, key: string): TreeNode | undefined {
  return tree.nodes.find((node) => node.primitiveKey === key)
}

function linked(tree: TopicTree, id: string, kind: 'HAS_COMPONENT' | 'REQUIRES_PRIMITIVE'): TreeNode[] {
  return tree.edges
    .filter((edge) => edge.kind === kind && edge.from === id)
    .map((edge) => nodeIn(tree, edge.to))
    .filter((node): node is TreeNode => node !== undefined)
}

export function childrenIn(tree: TopicTree, id: string): TreeNode[] {
  return linked(tree, id, 'HAS_COMPONENT')
}

export function requirementsIn(tree: TopicTree, id: string): TreeNode[] {
  return linked(tree, id, 'REQUIRES_PRIMITIVE')
}

export function parentIn(tree: TopicTree, id: string): TreeNode | undefined {
  const edge = tree.edges.find((item) => item.kind === 'HAS_COMPONENT' && item.to === id)
  return edge ? nodeIn(tree, edge.from) : undefined
}

export function ancestorsIn(tree: TopicTree, id: string): TreeNode[] {
  const chain: TreeNode[] = []
  let current = parentIn(tree, id)
  while (current && !chain.includes(current)) {
    chain.push(current)
    current = parentIn(tree, current.id)
  }
  return chain
}

export function depthIn(tree: TopicTree, id: string): number {
  return ancestorsIn(tree, id).length
}

export function withoutLessons(tree: TopicTree): TopicTree {
  return { ...tree, nodes: tree.nodes.map(({ lesson: _lesson, ...node }) => node) }
}
