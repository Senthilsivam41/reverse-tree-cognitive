import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { Check } from '../../../shared/topicSchema'
import { CheckQuestion } from '../../components/CheckQuestion'
import type { LiquidTopic } from './curriculum'
import { assessPrediction, FILE_LABS, type ScanCase } from './fileSkipping'
import { activityId } from './progress'
import { useLiquidJourney } from './journeyStore'

type SingleCheck = Extract<Check, { kind: 'single' }>

export function WalkthroughRead({ topic, background }: { topic: LiquidTopic; background?: string }) {
  const { journey, record } = useLiquidJourney()
  const id = activityId(topic.id, 'read')

  return (
    <>
      <p>{topic.reading}</p>
      <p><a href={topic.source}>Read the source</a></p>
      {background && <p className="fine">Suggested background · <Link to={background}>Per-file statistics</Link></p>}
      <CheckQuestion name={id} title="Read check" check={topic.read} alreadyPassed={journey.evidence[id] === 1}
        onResult={(correct) => { if (correct) record(id, 1) }} />
    </>
  )
}

export function WalkthroughRecall({ topic }: { topic: LiquidTopic }) {
  return (
    <div className="liquid-flashcards">
      {topic.recall.map((check, index) => <Flashcard key={check.prompt} id={activityId(topic.id, 'recall', index)} check={check} />)}
    </div>
  )
}

function Flashcard({ id, check }: { id: string; check: SingleCheck }) {
  const { journey, record } = useLiquidJourney()
  const [choice, setChoice] = useState('')
  const [result, setResult] = useState<'revealed' | 'right' | 'wrong' | null>(null)
  const credited = journey.evidence[id] === 1

  return (
    <form className="panel liquid-flashcard" onSubmit={(event) => {
      event.preventDefault()
      if (!choice || result) return
      const correct = choice === check.answer
      setResult(correct ? 'right' : 'wrong')
      if (correct) record(id, 1)
    }}>
      {credited && <p className="fine">Recall credited</p>}
      <fieldset className="choice-set" disabled={result !== null}>
        <legend>{check.prompt}</legend>
        {check.choices.map((item) => (
          <label className="choice" key={item.id}>
            <input type="radio" name={id} value={item.id} checked={choice === item.id} onChange={() => setChoice(item.id)} />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>
      {result ? (
        <>
          <p className={`feedback ${result === 'right' ? 'is-good' : result === 'wrong' ? 'is-bad' : ''}`} role="status">
            {result === 'right' ? 'Recalled correctly. ' : result === 'revealed' ? 'Answer revealed. ' : 'Keep practicing. '}{check.explain}
          </p>
          <button className="btn" type="button" onClick={() => { setResult(null); setChoice('') }}>Practice again</button>
        </>
      ) : (
        <div className="actions">
          <button className="btn btn-primary" type="submit" disabled={!choice}>Check recall</button>
          <button className="btn btn-ghost" type="button" onClick={() => setResult('revealed')}>Reveal answer</button>
        </div>
      )}
    </form>
  )
}

export function WalkthroughReuse({ topic }: { topic: LiquidTopic }) {
  const { journey, record } = useLiquidJourney()
  const scenarios = FILE_LABS[topic.id]

  return (
    <>
      {scenarios ? <FileLab topic={topic} scenarios={scenarios} /> : <p>{topic.challenge}</p>}
      <div className="liquid-rubric">
        {topic.reuse.map((check, index) => {
          const id = activityId(topic.id, 'reuse', index)
          return <CheckQuestion key={id} name={id} title={scenarios ? 'Explain the result' : `Apply the idea ${index + 1}`} check={check}
            alreadyPassed={journey.evidence[id] === 1} onResult={(correct) => { if (correct) record(id, 1) }} />
        })}
      </div>
    </>
  )
}

function FileLab({ topic, scenarios }: { topic: LiquidTopic; scenarios: readonly ScanCase[] }) {
  const [index, setIndex] = useState(0)
  const scenario = scenarios[index]!

  return (
    <section className="panel liquid-lab" aria-labelledby="liquid-file-lab-title">
      <h3 id="liquid-file-lab-title" tabIndex={-1}>{topic.id === 'statistics' ? 'Three-file challenge' : 'File-skipping lab'}</h3>
      <p>{topic.challenge}</p>
      {scenarios.length > 1 && (
        <label className="field liquid-case">Query and layout
          <select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
            {scenarios.map((item, position) => <option key={item.id} value={position}>{item.label}</option>)}
          </select>
        </label>
      )}
      <Prediction key={scenario.id} topic={topic.id} scenario={scenario} />
    </section>
  )
}

function Prediction({ topic, scenario }: { topic: LiquidTopic['id']; scenario: ScanCase }) {
  const { journey, record } = useLiquidJourney()
  const id = activityId(topic, 'reuse', scenario.id)
  const [selected, setSelected] = useState<string[]>([])
  const [result, setResult] = useState<ReturnType<typeof assessPrediction> | null>(null)

  return (
    <form onSubmit={(event) => {
      event.preventDefault()
      const prediction = assessPrediction(scenario, selected)
      record(id, prediction.score)
      setResult(prediction)
    }}>
      <p className="liquid-query"><code>customer_id = {scenario.customer === '7a' ? "'7a…'" : scenario.customer}
        {scenario.date ? ` AND event_date = '${scenario.date}'` : ''}</code></p>
      <p className="fine">Illustrative files · Best result {journey.evidence[id] ?? 0}/{scenario.max}</p>
      <fieldset className="liquid-files" disabled={result !== null}>
        <legend>Select every candidate file</legend>
        {scenario.files.map((file, index) => {
          const details = result?.considered[index]
          return (
            <label key={file.id} className="liquid-file">
              <span><input type="checkbox" checked={selected.includes(file.id)} onChange={(event) => {
                const checked = event.target.checked
                setSelected((current) => checked ? [...current, file.id] : current.filter((item) => item !== file.id))
              }} /> <strong>File {file.id}</strong></span>
              <span>{file.bounds ? `${file.bounds[0]}–${file.bounds[1]}` : file.date}{scenario.bucket !== undefined ? ` · Bucket ${file.bucket}` : ''}</span>
              {details && <span className="liquid-file-result">{details.candidate ? 'Consider' : 'Skip'} · {details.reason}
                {file.values ? ` Rows: ${file.values.join(', ')}.` : ''}</span>}
            </label>
          )
        })}
      </fieldset>
      {result ? (
        <>
          <p className={`feedback ${result.correctFiles === scenario.files.length ? 'is-good' : 'is-bad'}`} role="status">
            {result.candidates} of {scenario.files.length} files are candidates. You classified {result.correctFiles} correctly.
          </p>
          <button className="btn" type="button" onClick={() => { setSelected([]); setResult(null) }}>Try again</button>
        </>
      ) : <button className="btn btn-primary" type="submit">Check prediction</button>}
    </form>
  )
}
