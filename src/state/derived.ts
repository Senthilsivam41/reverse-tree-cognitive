import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import type { TopicTree } from '../../shared/topicSchema'
import { collectDue, deriveTopicView, type DueItem, type TopicView } from '../domain/progress'
import { useMastery } from './masteryStore'
import { useTopics } from './topicsStore'

export function useRouteTopic(): { topicId: string; tree: TopicTree | undefined } {
  const { topicId = '' } = useParams()
  const { treeById } = useTopics()
  return { topicId, tree: treeById(topicId) }
}

export function useTopicView(tree: TopicTree): TopicView {
  const { records, now } = useMastery()
  return useMemo(() => deriveTopicView(tree, records, now), [tree, records, now])
}

export function useDueItems(): DueItem[] {
  const { trees } = useTopics()
  const { records, now } = useMastery()
  return useMemo(() => collectDue(trees, records, now), [trees, records, now])
}
