import type { Analogy, TopicTree } from '../../shared/topicSchema'
import { CASSANDRA, CASSANDRA_ANALOGIES } from './cassandra'

export const CURATED_TOPICS: readonly TopicTree[] = [CASSANDRA]

const CURATED_ANALOGIES: Record<string, Record<string, Analogy[]>> = {
  [CASSANDRA.id]: CASSANDRA_ANALOGIES,
}

export function curatedTopic(id: string): TopicTree | undefined {
  return CURATED_TOPICS.find((topic) => topic.id === id)
}

export function curatedAnalogies(topicId: string, nodeId: string): Analogy[] {
  return CURATED_ANALOGIES[topicId]?.[nodeId] ?? []
}
