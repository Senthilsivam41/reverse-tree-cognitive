import { percent } from '../domain/progress'
import type { Understanding } from '../domain/mastery'

export function UnderstandingBar({
  value,
  label = 'Understanding',
}: {
  value: Understanding
  label?: string
}) {
  const total = percent(value.total)
  const parts = [
    { key: 'read', label: 'Read', share: value.read / 3, className: 'is-read' },
    { key: 'revise', label: 'Revise', share: value.revise / 3, className: 'is-revise' },
    { key: 'reuse', label: 'Reuse', share: value.reuse / 3, className: 'is-reuse' },
  ]
  return (
    <div className="understanding" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={total} aria-label={label}>
      <div className="understanding-track">
        {parts.map((part) => (
          <span key={part.key} className={`understanding-seg ${part.className}`} style={{ width: `${part.share * 100}%` }} />
        ))}
      </div>
      <p className="understanding-meta">
        <strong>{total}%</strong>
        <span>Read {percent(value.read)}%</span>
        <span>Revise {percent(value.revise)}%</span>
        <span>Reuse {percent(value.reuse)}%</span>
      </p>
    </div>
  )
}
