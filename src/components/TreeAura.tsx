/** Decorative reverse-tree mark for the home hero — roots at the top, leaves below. */
export function TreeAura() {
  return (
    <svg className="tree-aura" viewBox="0 0 360 280" role="img" aria-label="A reverse tree: roots above, branches below">
      <defs>
        <linearGradient id="aura-vein" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--heat)" stopOpacity="0.9" />
          <stop offset="45%" stopColor="var(--vein)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--leaf)" stopOpacity="0.7" />
        </linearGradient>
        <radialGradient id="aura-glow" cx="50%" cy="28%" r="55%">
          <stop offset="0%" stopColor="var(--heat)" stopOpacity="0.22" />
          <stop offset="55%" stopColor="var(--vein)" stopOpacity="0.08" />
          <stop offset="100%" stopColor="var(--vein)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="280" fill="url(#aura-glow)" />
      <path
        className="aura-path"
        d="M180 36 C180 36, 180 88, 180 110 M180 110 C120 130, 88 168, 70 214 M180 110 C240 130, 272 168, 290 214 M180 110 C150 150, 140 190, 132 236 M180 110 C210 150, 220 190, 228 236"
        stroke="url(#aura-vein)"
      />
      <circle className="aura-root" cx="180" cy="36" r="11" />
      <circle className="aura-node" cx="70" cy="214" r="7" />
      <circle className="aura-node is-hot" cx="132" cy="236" r="8" />
      <circle className="aura-node" cx="228" cy="236" r="7" />
      <circle className="aura-node" cx="290" cy="214" r="7" />
      <circle className="aura-branch" cx="180" cy="110" r="8" />
    </svg>
  )
}
