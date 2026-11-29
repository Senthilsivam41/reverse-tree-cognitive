import type { TreeNode } from '../../shared/topicSchema'

export type ReuseLabProps = {
  topicId: string
  node: TreeNode
  prompt: string
  best: number
  onScore: (score: number) => void
}
