import { describe, expect, it } from 'vitest'
import { LIQUID_TOPICS, question, seededQuestion } from './curriculum'
import { personalId, resolveDirection } from './exploration'
import { assessPrediction, FILE_LABS } from './fileSkipping'
import { activityId, addAnswer, addBranch, EMPTY_JOURNEY, learningProgress, parseJourney, recordEvidence, recordTrail, weightedProgress } from './progress'

describe('Liquid Clustering fixtures', () => {
  it('prunes by date and bucket independently', () => {
    const cases = FILE_LABS.hive!
    expect(cases.map((scenario) => assessPrediction(scenario, []).candidates)).toEqual([12, 3, 4, 1])
    expect(assessPrediction(cases[1]!, ['03-3', '04-3', '05-3']).score).toBe(1)
    expect(assessPrediction(cases[1]!, ['03-3', '04-3', '05-2']).score).toBe(0)
  })

  it('keeps conservative min/max candidates and measures the rewrite', () => {
    const [statistics] = FILE_LABS.statistics!
    const result = assessPrediction(statistics!, ['B', 'C'])
    expect(result.candidates).toBe(2)
    expect(result.score).toBe(3)
    expect(result.considered[1]?.file.values).not.toContain(42)
    expect(FILE_LABS.optimize!.map((scenario) => assessPrediction(scenario, []).candidates)).toEqual([3, 1, 3])
  })

  it('offers curated directions for a partitioning question', () => {
    expect(seededQuestion('Is this partitioning?')?.links).toEqual(['hive', 'statistics'])
    expect(seededQuestion('Tell me about Spark joins')).toBeUndefined()
  })
})

describe('weighted journey evidence', () => {
  it('uses the 30/30/40 score and requires all stages for completion', () => {
    expect(weightedProgress({ read: .8, recall: .6, reuse: .85 })).toMatchObject({ total: 76, complete: false })
    expect(weightedProgress({ read: .99, recall: 1, reuse: 1 })).toMatchObject({ total: 99.7, complete: false })
    expect(weightedProgress({ read: 1, recall: 1, reuse: 1 })).toMatchObject({ total: 100, complete: true })
  })

  it('keeps the best evidence and keeps alternate routes separate from the score', () => {
    const id = activityId('statistics', 'reuse', 'bounds')
    const first = recordEvidence(EMPTY_JOURNEY, id, 2)
    expect(recordEvidence(first, id, 2)).toBe(first)
    expect(recordEvidence(first, id, 1)).toBe(first)
    const updated = recordEvidence(first, id, 3)
    const explored = recordTrail(recordTrail(updated, ['statistics']), ['hive', 'statistics'])
    const restored = parseJourney(JSON.parse(JSON.stringify(explored)))
    expect(restored.trails).toEqual([['statistics'], ['hive', 'statistics']])
    expect(learningProgress(restored.evidence)).toEqual(learningProgress(updated.evidence))
    expect(restored.evidence[id]).toBe(3)
    expect(parseJourney({ version: 1, evidence: { [id]: 4, arbitrary: 1 } }).evidence).toEqual({})
  })

  it('reaches 100 on the published activities', () => {
    let journey = EMPTY_JOURNEY
    for (const topic of LIQUID_TOPICS) {
      journey = recordEvidence(journey, activityId(topic.id, 'read'), 1)
      topic.recall.forEach((_, index) => { journey = recordEvidence(journey, activityId(topic.id, 'recall', index), 1) })
      topic.reuse.forEach((_, index) => { journey = recordEvidence(journey, activityId(topic.id, 'reuse', index), 1) })
      for (const scenario of FILE_LABS[topic.id] ?? []) {
        journey = recordEvidence(journey, activityId(topic.id, 'reuse', scenario.id), scenario.max)
      }
    }
    expect(learningProgress(journey.evidence)).toMatchObject({ total: 100, complete: true })
  })

  it('only saves valid branches and preserves one checkpoint across alternate routes', () => {
    const title = 'Column statistics limits'
    const id = personalId(title)
    const branch = {
      id, title, parentId: 'statistics', reading: 'Statistics may be missing for some columns.',
      check: question('What if bounds are missing?', ['Keep the file', 'Skip the file'], 0, 'Missing bounds cannot rule out the file.'),
    }
    const direction = { kind: 'new', title: 'Column Statistics Limits', reason: 'See how data skipping handles absent bounds.' } as const
    const saved = addBranch(EMPTY_JOURNEY, branch)
    expect(addBranch(EMPTY_JOURNEY, { ...branch, parentId: 'missing' })).toBe(EMPTY_JOURNEY)
    expect(addBranch(EMPTY_JOURNEY, { ...branch, check: { ...branch.check, answer: 'missing' } })).toBe(EMPTY_JOURNEY)
    expect(addBranch(saved, { ...branch, parentId: 'hive' })).toBe(saved)
    expect(resolveDirection(direction, saved.branches)).toBe(id)
    expect(resolveDirection({ ...direction, title: 'Per-file statistics' }, saved.branches)).toBe('statistics')
    expect(recordTrail(saved, ['statistics', 'missing'])).toBe(saved)
    const explored = recordTrail(recordTrail(saved, ['statistics', id]), ['hive', id])
    const withEvidence = recordEvidence(explored, activityId(id, 'read'), 1)
    const answer = {
      id: '7839383f-979b-4a01-bc2b-341f4b168a3d', topicId: 'statistics', question: 'Can bounds be absent?',
      reply: 'Some files may be missing statistics.', directions: [direction],
    }
    const restored = parseJourney(JSON.parse(JSON.stringify(addAnswer(withEvidence, answer))))
    expect(restored).toMatchObject({ branches: [branch], trails: [['statistics', id], ['hive', id]], answers: [answer] })
    expect(restored.evidence).toEqual({ [activityId(id, 'read')]: 1 })
    expect(learningProgress(restored.evidence)).toEqual(learningProgress({}))
  })
})
