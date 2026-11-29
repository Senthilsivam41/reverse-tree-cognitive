import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Analogy, NodeLesson, TopicTree } from '../../shared/topicSchema'
import { CURATED_TOPICS, curatedTopic } from '../topics/registry'
import { EMPTY_META, TOPICS_KEY, parseTopics, readJson, writeJson, type Entry, type TopicMeta, type TopicsState } from './persist'

type TopicsActions = {
  saveTree: (tree: TopicTree) => void
  saveLesson: (topicId: string, nodeId: string, lesson: NodeLesson) => void
  removeTopic: (topicId: string) => void
  setEntry: (topicId: string, entry: Entry) => void
  touch: (topicId: string) => void
  toggleStep: (topicId: string, nodeId: string, index: number, length: number) => void
  bumpHint: (topicId: string, nodeId: string) => void
  setDraft: (topicId: string, nodeId: string, value: string) => void
  setNote: (topicId: string, nodeId: string, value: string) => void
  saveAnalogy: (topicId: string, nodeId: string, analogy: Analogy) => void
  resetProgress: () => void
}

export type TopicsApi = TopicsActions & {
  trees: readonly TopicTree[]
  treeById: (topicId: string) => TopicTree | undefined
  metaFor: (topicId: string) => TopicMeta
}

const TopicsContext = createContext<TopicsApi | null>(null)

export function analogyKey(nodeId: string, fromTopic: string): string {
  return `${nodeId}::${fromTopic.trim().toLowerCase()}`
}

function withMeta(state: TopicsState, topicId: string, change: (meta: TopicMeta) => TopicMeta): TopicsState {
  const current = state.meta[topicId] ?? EMPTY_META
  return { ...state, meta: { ...state.meta, [topicId]: change(current) } }
}

export function TopicsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<TopicsState>(() => parseTopics(readJson(localStorage, TOPICS_KEY)))

  useEffect(() => {
    writeJson(localStorage, TOPICS_KEY, state)
  }, [state])

  const actions = useMemo<TopicsActions>(() => {
    const update = (change: (state: TopicsState) => TopicsState) => setState(change)
    const meta = (topicId: string, change: (meta: TopicMeta) => TopicMeta) =>
      update((current) => withMeta(current, topicId, change))
    return {
      saveTree: (tree) => update((current) => ({ ...current, generated: { ...current.generated, [tree.id]: tree } })),
      saveLesson: (topicId, nodeId, lesson) =>
        update((current) => {
          const tree = current.generated[topicId]
          if (!tree) return current
          const nodes = tree.nodes.map((node) => (node.id === nodeId ? { ...node, lesson } : node))
          return { ...current, generated: { ...current.generated, [topicId]: { ...tree, nodes } } }
        }),
      removeTopic: (topicId) =>
        update((current) => {
          const { [topicId]: _tree, ...generated } = current.generated
          const { [topicId]: _meta, ...rest } = current.meta
          return { ...current, generated, meta: rest }
        }),
      setEntry: (topicId, entry) => meta(topicId, (current) => ({ ...current, entry })),
      touch: (topicId) => meta(topicId, (current) => ({ ...current, lastOpenedAt: Date.now() })),
      toggleStep: (topicId, nodeId, index, length) =>
        meta(topicId, (current) => {
          const steps = current.checklist[nodeId] ?? Array.from({ length }, () => false)
          const next = steps.slice()
          next[index] = !next[index]
          return { ...current, checklist: { ...current.checklist, [nodeId]: next } }
        }),
      bumpHint: (topicId, nodeId) =>
        meta(topicId, (current) => ({
          ...current,
          hints: { ...current.hints, [nodeId]: (current.hints[nodeId] ?? 0) + 1 },
        })),
      setDraft: (topicId, nodeId, value) =>
        meta(topicId, (current) => ({ ...current, drafts: { ...current.drafts, [nodeId]: value.slice(0, 8000) } })),
      setNote: (topicId, nodeId, value) =>
        meta(topicId, (current) => ({ ...current, notes: { ...current.notes, [nodeId]: value.slice(0, 4000) } })),
      saveAnalogy: (topicId, nodeId, analogy) =>
        meta(topicId, (current) => ({
          ...current,
          analogies: { ...current.analogies, [analogyKey(nodeId, analogy.fromTopic)]: analogy },
        })),
      resetProgress: () =>
        update((current) => ({
          ...current,
          meta: Object.fromEntries(Object.keys(current.meta).map((id) => [id, EMPTY_META])),
        })),
    }
  }, [])

  const api = useMemo<TopicsApi>(() => {
    const trees = [...CURATED_TOPICS, ...Object.values(state.generated)]
    return {
      ...actions,
      trees,
      treeById: (topicId) => curatedTopic(topicId) ?? state.generated[topicId],
      metaFor: (topicId) => state.meta[topicId] ?? EMPTY_META,
    }
  }, [actions, state])

  return <TopicsContext.Provider value={api}>{children}</TopicsContext.Provider>
}

export function useTopics(): TopicsApi {
  const value = useContext(TopicsContext)
  if (!value) throw new Error('useTopics must be used inside TopicsProvider')
  return value
}
