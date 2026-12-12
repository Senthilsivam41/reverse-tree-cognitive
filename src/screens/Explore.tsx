import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { UnderstandingBar } from '../components/UnderstandingBar'
import { deriveTopicView, pathEstimate } from '../domain/progress'
import { WalkthroughCard } from '../features/liquid-clustering/WalkthroughCard'
import { useMastery } from '../state/masteryStore'
import { CURATED_TOPICS } from '../topics/registry'

export function Explore() {
  const { records, now } = useMastery()

  useEffect(() => {
    document.title = 'Explore trees · ReverseTree'
  }, [])

  return (
    <main id="content" className="main">
      <p className="eyebrow">Catalog</p>
      <h1 className="display">Explore trees</h1>
      <p className="lede">
        Each curated tree starts from a production failure and climbs down to the primitives that explain it. Generate
        any other topic from the home page.
      </p>
      <div className="card-grid">
        <WalkthroughCard />
        {CURATED_TOPICS.map((tree) => {
          const view = deriveTopicView(tree, records, now)
          return (
            <article className="explore-card" key={tree.id}>
              <p className="eyebrow">Curated</p>
              <h2>{tree.title}</h2>
              <p>{tree.hook}</p>
              <UnderstandingBar value={view.understanding} label={`${tree.title} understanding`} />
              <p className="fine">{pathEstimate(view.remainingMinutes, view.totalMinutes)}</p>
              <Link className="btn btn-primary" to={`/t/${tree.id}`}>
                Open {tree.title}
              </Link>
            </article>
          )
        })}
      </div>
      <p className="fine">
        Want a different topic? <Link to="/">Generate a reverse tree</Link>.
      </p>
    </main>
  )
}
