export const TOKEN_SPACE = 360

export type RingNode = {
  id: string
  label: string
  token: number
  alive: boolean
}

export type KeyPoint = {
  id: string
  token: number
}

export const STARTING_NODES: RingNode[] = [
  { id: 'A', label: 'Node A', token: 0, alive: true },
  { id: 'B', label: 'Node B', token: 90, alive: true },
  { id: 'C', label: 'Node C', token: 180, alive: true },
  { id: 'D', label: 'Node D', token: 270, alive: true },
]

export const NODE_E: RingNode = { id: 'E', label: 'Node E', token: 45, alive: true }

export const LESSON_KEY: KeyPoint = { id: 'key_42', token: 60 }

export function hashToken(value: string): number {
  let hash = 2166136261
  for (const char of value) {
    hash ^= char.codePointAt(0) ?? 0
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % TOKEN_SPACE
}

export function clockwise(from: number, to: number): number {
  return (to - from + TOKEN_SPACE) % TOKEN_SPACE
}

export function aliveNodes(nodes: readonly RingNode[]): RingNode[] {
  return nodes
    .filter((node) => node.alive)
    .slice()
    .sort((a, b) => a.token - b.token || a.id.localeCompare(b.id))
}

export function replicaSet(token: number, nodes: readonly RingNode[], rf: number): RingNode[] {
  const alive = aliveNodes(nodes)
  if (alive.length === 0 || rf <= 0) return []
  const start = alive.findIndex((node) => node.token >= token)
  const index = start === -1 ? 0 : start
  const count = Math.min(rf, alive.length)
  return Array.from({ length: count }, (_, offset) => alive[(index + offset) % alive.length]!)
}

export function naivePrimary(token: number, nodes: readonly RingNode[]): RingNode | null {
  const alive = aliveNodes(nodes)
  if (alive.length === 0) return null
  return alive[token % alive.length] ?? null
}

export function uniformKeys(count = 100): KeyPoint[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `sample_${index}`,
    token: Math.floor((index * TOKEN_SPACE) / count),
  }))
}

export function remapPercent(
  before: readonly RingNode[],
  after: readonly RingNode[],
  keys: readonly KeyPoint[],
  mode: 'consistent' | 'naive',
): number {
  if (keys.length === 0) return 0
  let moved = 0
  for (const key of keys) {
    const previous =
      mode === 'consistent' ? replicaSet(key.token, before, 1)[0]?.id : naivePrimary(key.token, before)?.id
    const next =
      mode === 'consistent' ? replicaSet(key.token, after, 1)[0]?.id : naivePrimary(key.token, after)?.id
    if (previous !== next) moved += 1
  }
  return Math.round((moved / keys.length) * 100)
}

export function copiesRemainingAfterCrash(
  token: number,
  nodes: readonly RingNode[],
  rf: number,
  crashedId: string,
): string[] {
  const alive = nodes.map((node) => ({ ...node, alive: true }))
  return replicaSet(token, alive, rf)
    .filter((node) => node.id !== crashedId)
    .map((node) => node.id)
}

export function polar(token: number, radius: number, cx = 200, cy = 200): { x: number; y: number } {
  const radians = ((token - 90) * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(radians),
    y: cy + radius * Math.sin(radians),
  }
}
