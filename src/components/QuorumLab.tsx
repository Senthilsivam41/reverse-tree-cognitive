import { useState } from 'react'

type Props = {
  prompt: string
  explain: string
  miss: string
  mastered: boolean
  onMaster: () => void
}

export function QuorumLab({ prompt, explain, miss, mastered, onMaster }: Props) {
  const [reads, setReads] = useState(1)
  const [writes, setWrites] = useState(1)
  const [note, setNote] = useState<string | null>(mastered ? explain : null)
  const [ok, setOk] = useState(mastered)

  function check() {
    if (reads + writes > 3) {
      setOk(true)
      setNote(explain)
      onMaster()
      return
    }
    setOk(false)
    setNote(miss)
  }

  return (
    <section className="sandbox" aria-label="Quorum check">
      <h2>Quorum</h2>
      <p>{prompt}</p>
      <div className="control-row">
        <label className="field">
          R
          <select value={reads} onChange={(event) => setReads(Number(event.target.value))}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </label>
        <label className="field">
          W
          <select value={writes} onChange={(event) => setWrites(Number(event.target.value))}>
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
          </select>
        </label>
        <p className="mono">N = 3 · R + W = {reads + writes}</p>
      </div>
      <button className="btn btn-primary" type="button" onClick={check}>
        Check overlap
      </button>
      {note ? <p className={ok ? 'feedback is-good' : 'feedback is-bad'}>{note}</p> : null}
    </section>
  )
}
