import { describe, expect, it } from 'vitest'
import { CASSANDRA } from '../src/topics/cassandra'
import { CheckSchema, OutlineSchema, TopicTreeSchema, type Edge, type TopicTree } from './topicSchema'
import { validateTree, withImpliedRequirements } from './treeValidation'

const node = (id: string, layer: 'root' | 'branch' | 'leaf') => ({
  id,
  primitiveKey: id,
  layer,
  title: id,
  subtitle: id,
  minutes: 10,
})

const has = (from: string, to: string): Edge => ({ from, to, kind: 'HAS_COMPONENT' })
const requires = (from: string, to: string): Edge => ({ from, to, kind: 'REQUIRES_PRIMITIVE' })

const small = (): Pick<TopicTree, 'nodes' | 'edges' | 'diagnostic'> => ({
  nodes: [node('root', 'root'), node('mid', 'branch'), node('leaf', 'leaf')],
  edges: [has('root', 'mid'), has('mid', 'leaf')],
  diagnostic: [],
})

describe('validateTree', () => {
  it('accepts the curated Cassandra tree', () => {
    expect(TopicTreeSchema.safeParse(CASSANDRA).success).toBe(true)
    expect(validateTree(CASSANDRA)).toEqual({ ok: true })
  })

  it('rejects a cycle through requirement edges', () => {
    const tree = small()
    tree.edges.push(requires('leaf', 'root'))
    const result = validateTree(tree)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors).toContain('Edges form a cycle')
  })

  it('rejects two roots', () => {
    const tree = small()
    tree.nodes.push(node('other', 'root'))
    const result = validateTree(tree)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toMatch(/exactly one root/)
  })

  it('rejects an orphan node', () => {
    const tree = small()
    tree.nodes.push(node('stray', 'leaf'))
    const result = validateTree(tree)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.join(' ')).toMatch(/"stray" needs exactly one HAS_COMPONENT parent/)
  })

  it('rejects a leaf with components and a branch without them', () => {
    const tree = small()
    tree.nodes.push(node('extra', 'leaf'), node('empty', 'branch'))
    tree.edges.push(has('leaf', 'extra'), has('root', 'empty'))
    const result = validateTree(tree)
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.errors).toContain('Leaf "leaf" has components')
      expect(result.errors).toContain('Branch "empty" has no components')
    }
  })

  it('rejects edges to unknown nodes and diagnostics that map nowhere', () => {
    const tree = small()
    tree.edges.push(requires('mid', 'ghost'))
    expect(validateTree(tree).ok).toBe(false)

    const mapped = small()
    mapped.diagnostic.push({
      id: 'q',
      kicker: 'k',
      prompt: 'p',
      mapsTo: 'ghost',
      choices: [
        { id: 'a', label: 'A', correct: true },
        { id: 'b', label: 'B' },
      ],
    })
    const result = validateTree(mapped)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors[0]).toMatch(/maps to unknown node "ghost"/)
  })

  it('implies requirements only for parents without explicit ones', () => {
    const tree = small()
    tree.nodes.push(node('leaf-two', 'leaf'))
    tree.edges.push(has('mid', 'leaf-two'), requires('root', 'mid'))
    const implied = withImpliedRequirements(tree).edges.filter((edge) => edge.kind === 'REQUIRES_PRIMITIVE')
    expect(implied).toEqual([requires('root', 'mid'), requires('mid', 'leaf'), requires('mid', 'leaf-two')])
  })
})

describe('schema rejection', () => {
  it('rejects a check whose answer is not a choice', () => {
    const result = CheckSchema.safeParse({
      kind: 'single',
      prompt: 'p',
      choices: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
      answer: 'c',
      explain: 'e',
    })
    expect(result.success).toBe(false)
  })

  it('rejects an outline with missing fields or bad ids', () => {
    expect(OutlineSchema.safeParse({ title: 'Kafka' }).success).toBe(false)
    const outline = {
      title: 'Kafka',
      hook: 'h',
      problem: 'p',
      objectives: ['a', 'b'],
      nodes: [node('Root Node', 'root'), node('mid', 'branch'), node('leaf', 'leaf')],
      edges: [has('Root Node', 'mid'), has('mid', 'leaf')],
      diagnostic: [],
    }
    expect(OutlineSchema.safeParse(outline).success).toBe(false)
  })

  it('rejects non-https doc links', () => {
    const tree = structuredClone(CASSANDRA)
    tree.nodes[0]!.lesson!.docs = [{ href: 'http://example.com', label: 'x' }]
    expect(TopicTreeSchema.safeParse(tree).success).toBe(false)
  })
})
