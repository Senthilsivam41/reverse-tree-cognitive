import { useState } from 'react'
import type { Check } from '../../shared/topicSchema'
import { assertNever } from '../domain/assert'

function sameMembers(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false
  const wanted = new Set(right)
  return left.every((item) => wanted.has(item))
}

export function CheckQuestion({
  check,
  name,
  title = 'Checkpoint',
  alreadyPassed = false,
  onResult,
}: {
  check: Check
  name: string
  title?: string
  alreadyPassed?: boolean
  onResult: (correct: boolean) => void
}) {
  const [single, setSingle] = useState<string | null>(null)
  const [multi, setMulti] = useState<string[]>([])
  const [result, setResult] = useState<'right' | 'wrong' | null>(alreadyPassed ? 'right' : null)

  function submit() {
    let correct = false
    switch (check.kind) {
      case 'single':
        if (!single) return
        correct = single === check.answer
        break
      case 'multi':
        if (multi.length === 0) return
        correct = sameMembers(multi, check.answer)
        break
      default:
        return assertNever(check)
    }
    setResult(correct ? 'right' : 'wrong')
    onResult(correct)
  }

  const ready = check.kind === 'single' ? single !== null : multi.length > 0

  return (
    <section className="check" aria-label={title}>
      <h2>{title}</h2>
      <fieldset className="choice-set">
        <legend>{check.prompt}</legend>
        {check.choices.map((option) =>
          check.kind === 'single' ? (
            <label key={option.id} className={single === option.id ? 'choice is-selected' : 'choice'}>
              <input
                type="radio"
                name={name}
                value={option.id}
                checked={single === option.id}
                onChange={() => setSingle(option.id)}
              />
              <span>{option.label}</span>
            </label>
          ) : (
            <label key={option.id} className={multi.includes(option.id) ? 'choice is-selected' : 'choice'}>
              <input
                type="checkbox"
                name={`${name}-${option.id}`}
                checked={multi.includes(option.id)}
                onChange={() =>
                  setMulti((current) =>
                    current.includes(option.id) ? current.filter((id) => id !== option.id) : [...current, option.id],
                  )
                }
              />
              <span>{option.label}</span>
            </label>
          ),
        )}
      </fieldset>
      <button className="btn btn-primary" type="button" onClick={submit} disabled={!ready}>
        Check answer
      </button>
      {result ? (
        <p className={result === 'right' ? 'feedback is-good' : 'feedback is-bad'} role="status">
          {check.explain}
        </p>
      ) : null}
    </section>
  )
}
