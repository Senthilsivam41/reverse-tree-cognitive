import { useMemo, useState } from 'react'
import {
  LESSON_KEY,
  NODE_E,
  STARTING_NODES,
  hashToken,
  polar,
  remapPercent,
  replicaSet,
  uniformKeys,
  type KeyPoint,
  type RingNode,
} from '../domain/hashRing'

const SAMPLE = uniformKeys(100)
const CX = 220
const CY = 220
const RADIUS = 120

export function HashRing() {
  const [nodes, setNodes] = useState<RingNode[]>(STARTING_NODES)
  const [baseline, setBaseline] = useState<RingNode[] | null>(null)
  const [rf, setRf] = useState(3)
  const [keys, setKeys] = useState<KeyPoint[]>([LESSON_KEY])
  const [activeId, setActiveId] = useState(LESSON_KEY.id)
  const [draft, setDraft] = useState('user_99')

  const active = keys.find((key) => key.id === activeId) ?? LESSON_KEY
  const replicas = replicaSet(active.token, nodes, rf)
  const hasE = nodes.some((node) => node.id === 'E')
  const bAlive = nodes.find((node) => node.id === 'B')?.alive ?? true

  const stats = useMemo(() => {
    if (!baseline) return null
    return {
      consistent: remapPercent(baseline, nodes, SAMPLE, 'consistent'),
      naive: remapPercent(baseline, nodes, SAMPLE, 'naive'),
    }
  }, [baseline, nodes])

  function commit(next: RingNode[]) {
    setBaseline(nodes)
    setNodes(next)
  }

  function insertKey() {
    const id = draft.trim()
    if (!id) return
    const token = id === LESSON_KEY.id ? LESSON_KEY.token : hashToken(id)
    setKeys((current) => [...current.filter((key) => key.id !== id), { id, token }])
    setActiveId(id)
  }

  function reset() {
    setNodes(STARTING_NODES)
    setBaseline(null)
    setRf(3)
    setKeys([LESSON_KEY])
    setActiveId(LESSON_KEY.id)
  }

  const lastReplica = replicas[replicas.length - 1]
  const ownerLine =
    replicas.length > 0
      ? `${active.id} replicas: ${replicas.map((node) => node.id).join(', ')}.`
      : `${active.id} has no live owner.`
  const statLine = stats
    ? `Keys remapped: ${stats.consistent}% of 100 evenly spaced keys (vs ${stats.naive}% naive).`
    : 'Add a node or stop Node B to measure how many keys move.'

  return (
    <section className="sandbox" aria-label="Hash ring simulator">
      <h2>Hash ring</h2>
      <svg className="ring-svg" viewBox="0 0 440 440" role="img" aria-label={ownerLine}>
        <circle className="ring-track" cx={CX} cy={CY} r={RADIUS} />
        {lastReplica && replicas.length > 1 ? (
          <path className="ring-arc" d={arcPath(active.token, lastReplica.token)} />
        ) : null}
        {keys.map((key) => {
          const point = polar(key.token, RADIUS, CX, CY)
          const selected = key.id === active.id
          return (
            <g key={key.id}>
              <circle className={selected ? 'key-dot is-active' : 'key-dot'} cx={point.x} cy={point.y} r={selected ? 7 : 4} />
              {selected ? (
                <text className="ring-key" x={point.x} y={point.y - 14} textAnchor="middle">
                  {key.id}
                </text>
              ) : null}
            </g>
          )
        })}
        {nodes.map((node) => {
          const point = polar(node.token, RADIUS, CX, CY)
          const label = polar(node.token, RADIUS + 42, CX, CY)
          const holds = replicas.some((replica) => replica.id === node.id)
          const dotClass = !node.alive ? 'node-dot is-down' : holds ? 'node-dot is-hold' : 'node-dot'
          return (
            <g key={node.id}>
              <circle className={dotClass} cx={point.x} cy={point.y} r={12} />
              <text className="ring-label" x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle">
                {node.alive ? `${node.label} · ${node.token}` : `${node.label} down`}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="control-row">
        <button className="btn" type="button" onClick={() => commit([...nodes, NODE_E])} disabled={hasE}>
          Add Node E
        </button>
        <button
          className="btn"
          type="button"
          onClick={() => commit(nodes.map((node) => (node.id === 'B' ? { ...node, alive: !node.alive } : node)))}
        >
          {bAlive ? 'Kill Node B' : 'Restore Node B'}
        </button>
        <button className="btn btn-ghost" type="button" onClick={reset}>
          Reset ring
        </button>
      </div>
      <div className="control-row">
        <label className="field">
          Insert key
          <input value={draft} spellCheck={false} onChange={(event) => setDraft(event.target.value)} />
        </label>
        <button className="btn" type="button" onClick={insertKey}>
          Place key
        </button>
        <label className="field">
          RF
          <select value={rf} onChange={(event) => setRf(Number(event.target.value))}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </label>
      </div>
      <p className="telemetry" aria-live="polite">
        {ownerLine} {statLine}
      </p>
    </section>
  )
}

function arcPath(from: number, to: number): string {
  const start = polar(from, RADIUS, CX, CY)
  const end = polar(to, RADIUS, CX, CY)
  const sweep = (to - from + 360) % 360
  const large = sweep > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${RADIUS} ${RADIUS} 0 ${large} 1 ${end.x} ${end.y}`
}
