import { useState } from 'react'

const STAGES = [
  { title: 'Client write', body: 'The coordinator receives the mutation.' },
  { title: 'Commit log', body: 'The mutation is appended to the commit log on disk.' },
  { title: 'Memtable and ack', body: 'The same mutation enters the memtable. The write is acknowledged here.' },
  { title: 'SSTable flush', body: 'Later, the memtable flushes to an immutable SSTable. The log segment can be reclaimed.' },
  { title: 'Compaction', body: 'Compaction merges SSTables and drops overwritten cells. It is not part of the ack.' },
]

export function LsmLab() {
  const [step, setStep] = useState(0)
  const stage = STAGES[step] ?? STAGES[0]!

  return (
    <section className="sandbox" aria-label="Write path">
      <h2>Write path</h2>
      <ol className="stage-list">
        {STAGES.map((item, index) => (
          <li key={item.title} className={index === step ? 'is-current' : index < step ? 'is-done' : undefined}>
            {item.title}
          </li>
        ))}
      </ol>
      <p>{stage.body}</p>
      <button className="btn" type="button" onClick={() => setStep((current) => (current + 1) % STAGES.length)}>
        Advance the write
      </button>
    </section>
  )
}
