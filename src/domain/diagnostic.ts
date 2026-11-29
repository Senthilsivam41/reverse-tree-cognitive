import type { DiagnosticQuestion } from '../../shared/topicSchema'

export type Confidence = 'low' | 'medium' | 'high'

export type DiagnosticAnswer = {
  choiceId: string
  confidence: Confidence
}

export const UNSURE_ID = '__unsure'

export function unsureLabel(question: DiagnosticQuestion): string {
  return question.mapsTo === null
    ? "I'm not sure yet. Keep this story on my path."
    : "I'm not sure yet. Add this primitive to my tree."
}

export function skippedFromAnswers(
  questions: readonly DiagnosticQuestion[],
  answers: Readonly<Record<string, DiagnosticAnswer>>,
): string[] {
  const skipped: string[] = []
  for (const question of questions) {
    if (!question.mapsTo) continue
    const answer = answers[question.id]
    if (!answer || answer.choiceId === UNSURE_ID) continue
    const choice = question.choices.find((item) => item.id === answer.choiceId)
    const confident = answer.confidence === 'medium' || answer.confidence === 'high'
    if (choice?.correct && confident) skipped.push(question.mapsTo)
  }
  return skipped
}
