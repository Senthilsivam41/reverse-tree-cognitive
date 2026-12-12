import { useEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { PersonaSchema, type Persona } from '../../state/persist'
import { useProfile } from '../../state/profileStore'
import { LIQUID_TOPICS, liquidTopic } from './curriculum'
import { useLiquidJourney } from './journeyStore'
import { activities, activityId } from './progress'
import { locationFor } from './routes'

const PERSONA_GOALS: Record<Persona, {
  label: string
  goal: string
  evidence: { label: string; checks: { id: string; score: number }[] }[]
}> = {
  developer: {
    label: 'Developer',
    goal: 'Trace which files a customer lookup can skip.',
    evidence: [
      { label: 'Explained why a file stays a candidate when its bounds include the lookup value.',
        checks: [{ id: activityId('statistics', 'read'), score: 1 }] },
      { label: 'Classified all three files in the customer lookup lab.',
        checks: [{ id: activityId('statistics', 'reuse', 'bounds'), score: 3 }] },
    ],
  },
  architect: {
    label: 'Architect',
    goal: 'Compare file layouts for a workload and decide what to measure before a rewrite.',
    evidence: [
      { label: 'Predicted the candidate files before and after a customer-key rewrite.',
        checks: ['before', 'customer'].map((key) => ({ id: activityId('optimize', 'reuse', key), score: 1 })) },
      { label: 'Identified what to measure before choosing a layout.',
        checks: [{ id: activityId('why', 'reuse', 2), score: 1 }] },
    ],
  },
}

export function JourneyEvidence() {
  const { journey } = useLiquidJourney()
  const { persona, completedGoals, setPersona, setGoalCompleted } = useProfile()
  const location = useLocation()
  const heading = useRef<HTMLHeadingElement>(null)
  const goal = persona ? PERSONA_GOALS[persona] : undefined
  const matching = goal?.evidence.filter(({ checks }) => checks.every(({ id, score }) => journey.evidence[id] === score)) ?? []
  const concepts = [
    ...LIQUID_TOPICS.map(({ id, label }) => ({ id, label })),
    ...journey.branches.map(({ id, title }) => ({ id, label: title })),
  ]
  const labelFor = (id: string) => liquidTopic(id)?.label ?? journey.branches.find((branch) => branch.id === id)?.title
  const completed = concepts.flatMap(({ id, label }) => {
    const relevant = activities.filter((activity) => activity.topic === id)
    const checks = relevant.length
      ? relevant.filter((activity) => journey.evidence[activity.id] === activity.max).length
      : Number(journey.evidence[activityId(id, 'read')] === 1)
    const path = journey.trails.find((trail) => trail.at(-1) === id) ?? [id]
    return checks ? [{ id, label, checks, path }] : []
  })

  useEffect(() => {
    if (location.hash === '#journey') heading.current?.focus()
  }, [location.hash])

  return (
    <section className="panel liquid-profile" id="journey" aria-labelledby="journey-heading">
      <h2 id="journey-heading" tabIndex={-1} ref={heading}>Liquid Clustering journey</h2>
      <h3>Explored routes</h3>
      {journey.trails.length > 0
        ? <ul>{journey.trails.map((trail) => <li key={trail.join()}><Link to={locationFor(trail)}>{trail.map(labelFor).join(' → ')}</Link></li>)}</ul>
        : <p>No routes explored yet. <Link to={locationFor([])}>Open the walkthrough</Link></p>}
      <h3>Completed checkpoints</h3>
      {completed.length > 0
        ? <ul>{completed.map(({ id, label, checks, path }) => <li key={id}>
            <Link to={locationFor(path)}>{label}</Link> · {checks} {checks === 1 ? 'checkpoint' : 'checkpoints'}
          </li>)}</ul>
        : <p>No checkpoints completed yet.</p>}
      <label className="field liquid-persona">
        Learning persona (optional)
        <select value={persona ?? ''} onChange={(event) => {
          const parsed = PersonaSchema.safeParse(event.target.value)
          setPersona(parsed.success ? parsed.data : null)
        }}>
          <option value="">No persona</option>
          {PersonaSchema.options.map((value) => <option key={value} value={value}>{PERSONA_GOALS[value].label}</option>)}
        </select>
      </label>
      {goal && persona && <>
        <h3>{goal.label} goal</h3>
        <p>{goal.goal}</p>
        {matching.length > 0
          ? <ul>{matching.map(({ label }) => <li key={label}>{label}</li>)}</ul>
          : <p>No matching checkpoints completed yet.</p>}
        <label className="choice">
          <input type="checkbox" checked={completedGoals.includes(persona)}
            onChange={(event) => setGoalCompleted(persona, event.target.checked)} />
          <span>Mark my {goal.label.toLowerCase()} goal complete</span>
        </label>
      </>}
    </section>
  )
}
