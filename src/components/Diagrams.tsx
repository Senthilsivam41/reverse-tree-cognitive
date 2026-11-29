export function HashDiagram() {
  return (
    <figure className="diagram">
      <figcaption>Modulo moves almost every key. A ring moves one arc.</figcaption>
      <svg viewBox="0 0 320 120" role="img" aria-label="Four boxes reshuffling, beside a ring with one highlighted arc">
        <rect x="8" y="28" width="28" height="28" className="diagram-box" />
        <rect x="44" y="28" width="28" height="28" className="diagram-box" />
        <rect x="80" y="28" width="28" height="28" className="diagram-box" />
        <rect x="116" y="28" width="28" height="28" className="diagram-box is-new" />
        <path d="M22 62 C40 90, 70 90, 90 62" className="diagram-arrow" />
        <circle cx="230" cy="62" r="36" className="diagram-ring" />
        <path d="M230 26 A36 36 0 0 1 262 80" className="diagram-arc" />
      </svg>
    </figure>
  )
}

export function GossipDiagram() {
  return (
    <figure className="diagram">
      <figcaption>Peers keep the higher (generation, version) rumor.</figcaption>
      <svg viewBox="0 0 320 120" role="img" aria-label="Three nodes linked by gossip, C labeled generation 1 version 4">
        <circle cx="60" cy="60" r="18" className="diagram-ring" />
        <circle cx="160" cy="60" r="18" className="diagram-ring" />
        <circle cx="260" cy="60" r="18" className="diagram-ring" />
        <path d="M78 60 H142 M178 60 H242" className="diagram-arrow" />
        <text x="60" y="64" textAnchor="middle" className="diagram-text">
          A
        </text>
        <text x="160" y="64" textAnchor="middle" className="diagram-text">
          B
        </text>
        <text x="260" y="64" textAnchor="middle" className="diagram-text">
          C
        </text>
        <text x="260" y="104" textAnchor="middle" className="diagram-text">
          (1, 4)
        </text>
      </svg>
    </figure>
  )
}

export function LsmDiagram() {
  return (
    <figure className="diagram">
      <figcaption>The acknowledgement sits on the commit log and the memtable, before the flush.</figcaption>
      <svg viewBox="0 0 320 140" role="img" aria-label="Commit log, memtable, then a later flush to an SSTable">
        <rect x="20" y="16" width="180" height="28" className="diagram-box" />
        <rect x="20" y="52" width="180" height="28" className="diagram-box" />
        <rect x="20" y="96" width="180" height="28" className="diagram-box" />
        <text x="110" y="35" textAnchor="middle" className="diagram-text">
          Commit log
        </text>
        <text x="110" y="71" textAnchor="middle" className="diagram-text">
          Memtable · ack
        </text>
        <text x="110" y="115" textAnchor="middle" className="diagram-text">
          SSTable flush
        </text>
        <path d="M210 66 H250" className="diagram-arrow" />
      </svg>
    </figure>
  )
}

function clip(label: string, max: number): string {
  return label.length > max ? `${label.slice(0, max - 1)}…` : label
}

export function NodeContextDiagram({
  title,
  parent,
  requirements,
}: {
  title: string
  parent: string | null
  requirements: readonly string[]
}) {
  const shown = requirements.slice(0, 3)
  const width = 320
  const slot = shown.length > 0 ? width / shown.length : width
  return (
    <figure className="diagram">
      <figcaption>
        {parent ? `${title} is a component of ${parent}.` : `${title} is the root of this tree.`}
        {shown.length > 0 ? ' It rests on the primitives below it.' : ' Nothing below it has to be learned first.'}
      </figcaption>
      <svg viewBox="0 0 320 170" role="img" aria-label={`Where ${title} sits in the tree`}>
        {parent ? (
          <>
            <rect x="80" y="6" width="160" height="30" className="diagram-box" />
            <text x="160" y="26" textAnchor="middle" className="diagram-text">
              {clip(parent, 24)}
            </text>
            <path d="M160 36 V62" className="diagram-arrow" />
          </>
        ) : null}
        <rect x="70" y="62" width="180" height="34" className="diagram-box is-new" />
        <text x="160" y="84" textAnchor="middle" className="diagram-text">
          {clip(title, 26)}
        </text>
        {shown.map((requirement, index) => {
          const center = slot * index + slot / 2
          return (
            <g key={requirement}>
              <path d={`M160 96 L${center} 128`} className="diagram-arc" />
              <rect x={center - 48} y="128" width="96" height="30" className="diagram-box" />
              <text x={center} y="148" textAnchor="middle" className="diagram-text">
                {clip(requirement, 13)}
              </text>
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

export function QuorumDiagram() {
  return (
    <figure className="diagram">
      <figcaption>R and W overlap when their sum is greater than N.</figcaption>
      <svg viewBox="0 0 320 100" role="img" aria-label="Three replicas, with read and write brackets that share the middle replica">
        <circle cx="80" cy="40" r="10" className="diagram-ring" />
        <circle cx="160" cy="40" r="10" className="diagram-box is-new" />
        <circle cx="240" cy="40" r="10" className="diagram-ring" />
        <path d="M80 70 H160" className="diagram-arc" />
        <path d="M160 82 H240" className="diagram-arrow" />
        <text x="120" y="96" textAnchor="middle" className="diagram-text">
          R
        </text>
        <text x="200" y="96" textAnchor="middle" className="diagram-text">
          W
        </text>
      </svg>
    </figure>
  )
}
