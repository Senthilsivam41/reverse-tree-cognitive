import { useEffect, useState, type ReactNode } from 'react'
import type { DocLink } from '../../shared/topicSchema'
import { useProfile } from '../state/profileStore'
import { useTopics } from '../state/topicsStore'

type Props = {
  topicId: string
  nodeId: string
  why: string
  steps: string[]
  hints: string[]
  docs: readonly DocLink[]
  diagram: ReactNode
}

export function SupportPane({ topicId, nodeId, why, steps, hints, docs, diagram }: Props) {
  const { representation } = useProfile()
  const { metaFor, toggleStep, bumpHint } = useTopics()
  const meta = metaFor(topicId)
  const checks = meta.checklist[nodeId] ?? steps.map(() => false)
  const shown = meta.hints[nodeId] ?? 0
  const [speaking, setSpeaking] = useState(false)

  useEffect(() => {
    return () => window.speechSynthesis?.cancel()
  }, [])

  function toggleSpeech() {
    if (!window.speechSynthesis) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const utterance = new SpeechSynthesisUtterance(`${why} ${steps.join(' ')}`)
    utterance.onend = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(utterance)
    setSpeaking(true)
  }

  return (
    <section className="support" aria-label="Supportive information">
      <h2>Why it exists</h2>
      {representation === 'diagram' ? (
        <>
          {diagram}
          <details>
            <summary>Read this as text</summary>
            <p>{why}</p>
          </details>
        </>
      ) : (
        <p>{why}</p>
      )}
      {representation === 'audio' ? (
        <button className="btn" type="button" onClick={toggleSpeech}>
          {speaking ? 'Stop audio' : 'Play the explanation'}
        </button>
      ) : null}
      <h2>Procedural steps</h2>
      <ul className="steps">
        {steps.map((step, index) => (
          <li key={step}>
            <label>
              <input
                type="checkbox"
                checked={checks[index] ?? false}
                onChange={() => toggleStep(topicId, nodeId, index, steps.length)}
              />
              <span>{step}</span>
            </label>
          </li>
        ))}
      </ul>
      <ul className="doc-list">
        {docs.map((doc) => (
          <li key={doc.href}>
            <a href={doc.href} target="_blank" rel="noreferrer">
              {doc.label}
            </a>
            {doc.verified === false ? <span className="fine"> · verify this link</span> : null}
          </li>
        ))}
      </ul>
      {shown > 0 ? (
        <ul className="hint-list">
          {hints.slice(0, shown).map((hint) => (
            <li key={hint}>{hint}</li>
          ))}
        </ul>
      ) : null}
      <button
        className="btn btn-ghost"
        type="button"
        onClick={() => bumpHint(topicId, nodeId)}
        disabled={shown >= hints.length}
      >
        {shown === 0 ? 'Need a hint?' : shown >= hints.length ? 'That is the full hint' : 'More scaffolding'}
      </button>
    </section>
  )
}
