export function LeaderBottleneckFigure() {
  return (
    <figure className="failure">
      <svg viewBox="0 0 420 168" role="img" aria-labelledby="failure-title failure-desc">
        <title id="failure-title">Leader bottleneck</title>
        <desc id="failure-desc">
          One hundred thousand writes a second hit a leader. The leader stalls. Two followers wait on failover.
        </desc>
        <text x="4" y="18" className="diagram-text">
          100k writes/sec
        </text>
        <path d="M4 36 H150" className="write-arrow" />
        <path d="M142 30 L154 36 L142 42" className="write-arrow" />
        <rect x="162" y="14" width="108" height="44" className="leader-box" />
        <text x="216" y="41" textAnchor="middle" className="diagram-text">
          Leader
        </text>
        <path d="M196 62 V100" className="break-link" />
        <path d="M236 62 V100" className="break-link" />
        <rect x="16" y="108" width="120" height="36" className="follower-box" />
        <rect x="250" y="108" width="120" height="36" className="follower-box" />
        <text x="76" y="131" textAnchor="middle" className="diagram-text">
          Follower
        </text>
        <text x="310" y="131" textAnchor="middle" className="diagram-text">
          Follower
        </text>
      </svg>
      <figcaption>Failover latency while a new leader is chosen.</figcaption>
    </figure>
  )
}
