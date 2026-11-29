import { describe, expect, it } from 'vitest'
import type { TopicTree } from '../../shared/topicSchema'
import { CASSANDRA } from '../topics/cassandra'
import { skippedFromAnswers, UNSURE_ID } from './diagnostic'
import { EMPTY_RECORD, applyRead, applyRecall, applySkip, type PrimitiveRecord } from './mastery'
import { collectDue, deriveTopicView } from './progress'

const T0 = Date.UTC(2026, 0, 1)
const done = (): PrimitiveRecord => applyRecall(applyRead(EMPTY_RECORD, T0), true, T0)

describe('topic view', () => {
  it('matches the wireframe after the storage leaf is skipped', () => {
    const view = deriveTopicView(CASSANDRA, { 'lsm-tree': applySkip(EMPTY_RECORD, T0) }, T0)
    expect(view.doneCount).toBe(1)
    expect(view.total).toBe(7)
    expect(view.recommendedId).toBe('consistent-hashing')
    expect(view.nodes['consistent-hashing']!.status).toBe('recommended')
    expect(view.nodes.gossip!.status).toBe('todo')
    expect(view.nodes['lsm-storage']!.status).toBe('skipped')
    expect(view.nodes['lsm-engine']!.status).toBe('todo')
    expect(view.nodes.ring!.status).toBe('locked')
    expect(view.nodes.cassandra!.status).toBe('locked')
  })

  it('opens the ring only after hashing and gossip both pass a recall', () => {
    const hashingOnly = deriveTopicView(CASSANDRA, { 'consistent-hashing': done() }, T0)
    expect(hashingOnly.nodes.ring!.status).toBe('locked')

    const readOnly = deriveTopicView(
      CASSANDRA,
      { 'consistent-hashing': done(), 'gossip-protocol': applyRead(EMPTY_RECORD, T0) },
      T0,
    )
    expect(readOnly.nodes.ring!.status).toBe('locked')

    const both = deriveTopicView(CASSANDRA, { 'consistent-hashing': done(), 'gossip-protocol': done() }, T0)
    expect(both.nodes.ring!.status).toBe('todo')
    expect(both.nodes.membership!.status).toBe('todo')
  })

  it('opens the root once every branch is done', () => {
    const records = Object.fromEntries(
      ['cassandra/ring-replication', 'cassandra/cluster-membership', 'cassandra/lsm-engine'].map((key) => [key, done()]),
    )
    expect(deriveTopicView(CASSANDRA, records, T0).nodes.cassandra!.status).toBe('available')
  })

  it('weights the understanding bar by minutes and splits it into read, revise, and reuse', () => {
    const view = deriveTopicView(CASSANDRA, { 'lsm-tree': applyRead(EMPTY_RECORD, T0) }, T0)
    expect(view.totalMinutes).toBe(240)
    expect(view.understanding.read).toBeCloseTo(35 / 240)
    expect(view.understanding.revise).toBe(0)
    expect(view.understanding.total).toBeCloseTo(35 / 240 / 3)
  })

  it('carries a primitive mastered in one topic into another', () => {
    const dynamo: TopicTree = {
      id: 'amazon-dynamodb',
      source: 'generated',
      title: 'Amazon DynamoDB',
      hook: 'h',
      problem: 'p',
      objectives: ['a', 'b'],
      nodes: [
        { id: 'dynamodb', primitiveKey: 'amazon-dynamodb', layer: 'root', title: 'DynamoDB', subtitle: 's', minutes: 30 },
        { id: 'partitions', primitiveKey: 'dynamodb/partitions', layer: 'branch', title: 'Partitions', subtitle: 's', minutes: 20 },
        { id: 'hashing', primitiveKey: 'consistent-hashing', layer: 'leaf', title: 'Consistent hashing', subtitle: 's', minutes: 30 },
      ],
      edges: [
        { from: 'dynamodb', to: 'partitions', kind: 'HAS_COMPONENT' },
        { from: 'partitions', to: 'hashing', kind: 'HAS_COMPONENT' },
        { from: 'dynamodb', to: 'partitions', kind: 'REQUIRES_PRIMITIVE' },
        { from: 'partitions', to: 'hashing', kind: 'REQUIRES_PRIMITIVE' },
      ],
      diagnostic: [],
    }
    const view = deriveTopicView(dynamo, { 'consistent-hashing': done() }, T0)
    expect(view.nodes.hashing!.done).toBe(true)
    expect(view.nodes.partitions!.status).toBe('recommended')

    const due = collectDue([CASSANDRA, dynamo], { 'consistent-hashing': done() }, T0 + 2 * 86_400_000)
    expect(due).toHaveLength(1)
    expect(due[0]!.tree.id).toBe(CASSANDRA.id)
  })
})

describe('diagnostic pruning', () => {
  it('skips a node only on a correct, confident answer', () => {
    const skipped = skippedFromAnswers(CASSANDRA.diagnostic, {
      partitioning: { choiceId: 'remap', confidence: 'high' },
      'failure-detection': { choiceId: 'gossip', confidence: 'low' },
      'write-path': { choiceId: UNSURE_ID, confidence: 'low' },
    })
    expect(skipped).toEqual(['consistent-hashing'])
  })
})
