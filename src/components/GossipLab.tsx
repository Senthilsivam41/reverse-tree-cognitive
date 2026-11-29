import { useState } from 'react'

type Peer = {
  id: string
  generation: number
  version: number
  misses: number
}

function fresh(): Peer[] {
  return [
    { id: 'A', generation: 1, version: 4, misses: 0 },
    { id: 'B', generation: 1, version: 4, misses: 0 },
    { id: 'C', generation: 1, version: 4, misses: 0 },
  ]
}

export function GossipLab() {
  const [peers, setPeers] = useState<Peer[]>(fresh)
  const [version, setVersion] = useState(4)

  function heartbeat() {
    const next = version + 1
    setVersion(next)
    setPeers((current) => current.map((peer) => ({ ...peer, generation: 1, version: next, misses: 0 })))
  }

  function drop() {
    setPeers((current) =>
      current.map((peer) => (peer.id === 'C' ? peer : { ...peer, misses: peer.misses + 1 })),
    )
  }

  return (
    <section className="sandbox" aria-label="Gossip lab">
      <h2>Gossip lab</h2>
      <p className="mono">C local clock: (generation 1, version {version})</p>
      <ul className="peer-list">
        {peers.map((peer) => {
          const mark =
            peer.id === 'C' ? 'Speaking' : peer.misses >= 3 ? 'Locally down' : peer.misses > 0 ? `Suspected · ${peer.misses}` : 'Up'
          return (
            <li key={peer.id}>
              <span>Node {peer.id}</span>
              <span className="mono">
                seen ({peer.generation}, {peer.version})
              </span>
              <span>{mark}</span>
            </li>
          )
        })}
      </ul>
      <div className="control-row">
        <button className="btn" type="button" onClick={heartbeat}>
          Deliver C&apos;s heartbeat
        </button>
        <button className="btn" type="button" onClick={drop}>
          Drop C&apos;s heartbeat
        </button>
      </div>
      <p>Three missed heartbeats mark C down on A and B. The token ranges stay where they are.</p>
    </section>
  )
}
