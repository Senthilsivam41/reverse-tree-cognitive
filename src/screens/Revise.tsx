import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { dueLabel } from '../domain/mastery'
import { useDueItems } from '../state/derived'
import { useMastery } from '../state/masteryStore'

export function Revise() {
  const due = useDueItems()
  const { now } = useMastery()

  useEffect(() => {
    document.title = 'Revise · ReverseTree'
  }, [])

  return (
    <main id="content" className="main">
      <p className="eyebrow">Spaced recall</p>
      <h1 className="display">Due today</h1>
      <p className="lede">
        {due.length === 0
          ? 'Nothing is due. Finish a Read checkpoint to schedule the first recall.'
          : `${due.length} primitive${due.length === 1 ? '' : 's'} waiting for a quick check.`}
      </p>
      <ul className="portfolio-list">
        {due.map((item) => (
          <li key={`${item.tree.id}:${item.node.id}`}>
            <div>
              <span className="node-kicker">{item.tree.title}</span>
              <strong>{item.node.title}</strong>
              <span className="fine">{dueLabel(item.record, now)}</span>
            </div>
            <Link className="btn" to={`/t/${item.tree.id}/learn/${item.node.id}?stage=revise`}>
              Revise
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}
