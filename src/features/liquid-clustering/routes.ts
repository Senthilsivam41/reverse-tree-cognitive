import { LIQUID_PATH } from './curriculum'
import type { Stage } from './progress'

export type PreviousAnswer = { path: string[]; id: string; stage: Stage }

export function locationFor(path: string[], stage: Stage = 'read', answer?: string, back?: PreviousAnswer) {
  const query = new URLSearchParams()
  if (path.length) query.set('path', path.join(','))
  if (stage !== 'read') query.set('stage', stage)
  if (answer) query.set('answer', answer)
  if (back) {
    query.set('back', back.id)
    if (back.path.length) query.set('from', back.path.join(','))
    if (back.stage !== 'read') query.set('fromStage', back.stage)
  }
  return query.size ? `${LIQUID_PATH}?${query}` : LIQUID_PATH
}

export const THREE_FILE_CHALLENGE = locationFor(['statistics'], 'reuse')

export function extendPath(path: string[], topic: string): string[] {
  const position = path.indexOf(topic)
  return position === -1 ? [...path, topic] : path.slice(0, position + 1)
}

export function parseStage(value: string | null): Stage {
  return value === 'recall' || value === 'reuse' ? value : 'read'
}
