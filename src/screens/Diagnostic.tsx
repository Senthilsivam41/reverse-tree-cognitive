import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { TopicTree } from '../../shared/topicSchema'
import {
  skippedFromAnswers,
  unsureLabel,
  UNSURE_ID,
  type Confidence,
  type DiagnosticAnswer,
} from '../domain/diagnostic'
import { nodeIn } from '../domain/graph'
import { useRouteTopic } from '../state/derived'
import { useMastery } from '../state/masteryStore'
import { useProfile } from '../state/profileStore'
import { useTopics } from '../state/topicsStore'

const SUGGESTED = ['SQL', 'Git', 'HTTP', 'Linux', 'Hash tables', 'JavaScript', 'Python', 'Docker']

export function Diagnostic() {
  const { topicId, tree } = useRouteTopic()
  if (!tree) return <Navigate to="/" replace />
  return <DiagnosticBody topicId={topicId} tree={tree} />
}

function DiagnosticBody({ topicId, tree }: { topicId: string; tree: TopicTree }) {
  const { knownTopics, setKnownTopics } = useProfile()
  const { setEntry } = useTopics()
  const { skip } = useMastery()
  const [step, setStep] = useState<'known' | 'ask' | 'done'>('known')
  const [draftKnown, setDraftKnown] = useState(knownTopics)
  const [custom, setCustom] = useState('')
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, DiagnosticAnswer>>({})
  const [choiceId, setChoiceId] = useState<string | null>(null)
  const [confidence, setConfidence] = useState<Confidence | null>(null)
  const [skippedIds, setSkippedIds] = useState<string[]>([])

  useEffect(() => {
    document.title = `Diagnostic · ${tree.title}`
  }, [tree.title])

  const questions = tree.diagnostic
  const question = questions[index]
  const selectedUnsure = choiceId === UNSURE_ID
  const ready = choiceId !== null && (selectedUnsure || confidence !== null)

  function toggleKnown(topic: string) {
    setDraftKnown((current) =>
      current.some((item) => item.toLowerCase() === topic.toLowerCase())
        ? current.filter((item) => item.toLowerCase() !== topic.toLowerCase())
        : [...current, topic],
    )
  }

  function remember(): Record<string, DiagnosticAnswer> {
    if (!question || !choiceId) return answers
    const next = { ...answers, [question.id]: { choiceId, confidence: confidence ?? 'low' } }
    setAnswers(next)
    return next
  }

  function go(nextIndex: number) {
    const saved = remember()
    const upcoming = questions[nextIndex]
    const prior = upcoming ? saved[upcoming.id] : undefined
    setChoiceId(prior?.choiceId ?? null)
    setConfidence(prior?.confidence ?? null)
    setIndex(nextIndex)
  }

  function finish() {
    const saved = remember()
    const nodeIds = skippedFromAnswers(questions, saved)
    const keys = nodeIds
      .map((id) => nodeIn(tree, id)?.primitiveKey)
      .filter((key): key is string => Boolean(key))
    skip(keys)
    setSkippedIds(nodeIds)
    setEntry(topicId, 'diagnosed')
    setStep('done')
  }

  if (step === 'known') {
    return (
      <main id="content" className="main">
        <header className="flowbar">
          <Link to={`/t/${topicId}`}>Back to overview</Link>
          <p className="step-label">Step 0</p>
        </header>
        <h1 className="display">What do you already know well?</h1>
        <p className="lede">Analogies during Read will draw on these. You can edit them later on your profile.</p>
        <div className="chip-row" role="list">
          {[...new Set([...SUGGESTED, ...draftKnown])].map((topic) => {
            const on = draftKnown.some((item) => item.toLowerCase() === topic.toLowerCase())
            return (
              <button key={topic} className={on ? 'chip is-on' : 'chip'} type="button" role="listitem" onClick={() => toggleKnown(topic)}>
                {topic}
              </button>
            )
          })}
        </div>
        <form
          className="home-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (!custom.trim()) return
            toggleKnown(custom.trim())
            setCustom('')
          }}
        >
          <label className="field">
            Add another
            <input value={custom} onChange={(event) => setCustom(event.target.value)} maxLength={80} />
          </label>
          <button className="btn" type="submit" disabled={!custom.trim()}>
            Add
          </button>
        </form>
        <div className="actions">
          <button
            className="btn btn-primary"
            type="button"
            onClick={() => {
              setKnownTopics(draftKnown)
              if (questions.length === 0) {
                setEntry(topicId, 'diagnosed')
                setStep('done')
              } else {
                setStep('ask')
              }
            }}
          >
            {questions.length === 0 ? 'Open the tree' : 'Continue to diagnostic'}
          </button>
        </div>
      </main>
    )
  }

  if (step === 'done' || !question) {
    const leaves = tree.nodes.filter((node) => node.layer === 'leaf')
    const skipped = leaves.filter((node) => skippedIds.includes(node.id))
    const kept = leaves.filter((node) => !skippedIds.includes(node.id))
    return (
      <main id="content" className="main">
        <header className="flowbar">
          <Link to={`/t/${topicId}`}>Back to overview</Link>
          <p className="step-label">Mapped</p>
        </header>
        <h1 className="display">Your starting point</h1>
        <div className="grid-2">
          <section className="panel">
            <h2>On your tree</h2>
            <ul className="result-list">
              {kept.map((node) => (
                <li key={node.id}>{node.title}</li>
              ))}
            </ul>
          </section>
          <section className="panel">
            <h2>Skipped</h2>
            {skipped.length === 0 ? (
              <p>Nothing was pruned. Low confidence stays on the tree even when the answer was right.</p>
            ) : (
              <ul className="result-list">
                {skipped.map((node) => (
                  <li key={node.id}>{node.title}</li>
                ))}
              </ul>
            )}
          </section>
        </div>
        <div className="actions">
          <Link className="btn btn-primary" to={`/t/${topicId}/tree`}>
            Open your tree
          </Link>
        </div>
      </main>
    )
  }

  const choices = [
    ...question.choices.map((choice) => ({ id: choice.id, label: choice.label })),
    { id: UNSURE_ID, label: unsureLabel(question) },
  ]

  return (
    <main id="content" className="main">
      <header className="flowbar">
        <Link to={`/t/${topicId}`}>Back to overview</Link>
        <p>Diagnostic check · {tree.title}</p>
        <p className="step-label">
          Step {index + 1} of {questions.length}
        </p>
      </header>
      <h1 className="display">Map your starting point</h1>
      <p className="lede">No timer. Skip anything you are unsure of.</p>
      <fieldset className="choice-set">
        <legend>
          <span className="eyebrow">{question.kicker}</span>
          {question.prompt}
        </legend>
        {choices.map((choice) => (
          <label key={choice.id} className={choiceId === choice.id ? 'choice is-selected' : 'choice'}>
            <input
              type="radio"
              name={question.id}
              value={choice.id}
              checked={choiceId === choice.id}
              onChange={() => setChoiceId(choice.id)}
            />
            <span>{choice.label}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="choice-set confidence">
        <legend>Confidence</legend>
        <div className="seg">
          {(['low', 'medium', 'high'] as const).map((level) => (
            <label key={level} className={confidence === level ? 'seg-btn is-on' : 'seg-btn'}>
              <input
                type="radio"
                name={`${question.id}-confidence`}
                value={level}
                checked={confidence === level}
                onChange={() => setConfidence(level)}
              />
              {level}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="actions">
        <button className="btn btn-ghost" type="button" onClick={() => go(index - 1)} disabled={index === 0}>
          Previous
        </button>
        {index < questions.length - 1 ? (
          <button className="btn btn-primary" type="button" onClick={() => go(index + 1)} disabled={!ready}>
            Next question
          </button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={finish} disabled={!ready}>
            See my tree
          </button>
        )}
      </div>
    </main>
  )
}
