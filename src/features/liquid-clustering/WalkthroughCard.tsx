import { Link } from 'react-router-dom'
import { LIQUID_PATH, LIQUID_TITLE } from './curriculum'

export function WalkthroughCard({ heading: Heading = 'h2' }: { heading?: 'h2' | 'h3' }) {
  return (
    <article className="explore-card">
      <p className="eyebrow">Curated walkthrough</p>
      <Heading>{LIQUID_TITLE}</Heading>
      <p>Predict which files a customer lookup can skip, then trace how file statistics and clustering change the result.</p>
      <Link className="btn btn-primary" to={LIQUID_PATH}>Open Liquid Clustering</Link>
    </article>
  )
}
