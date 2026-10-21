import { describe, expect, it } from 'vitest'
import { draftStepsFromDescription } from '../../processMap/draftFromDescription'
import { evaluateProcess } from '../evaluateProcess'
import { HOLDOUT_SCENARIOS, SCENARIOS, type CalibrationScenario } from './scenarios'

const evaluate = (s: CalibrationScenario) => evaluateProcess({ businessGoal: '', answers: s.answers, steps: s.steps })

describe.each([
  ['calibration', SCENARIOS],
  ['hold-out', HOLDOUT_SCENARIOS],
])('%s scenarios match a consultant\'s recommendations', (_, set) => {
  it.each(set.map((s) => [s.name, s] as const))('%s', (_, scenario) => {
    const result = evaluate(scenario)
    const got = result.findings.map((f) => `${f.name}: ${f.recommendation}`)
    const want = scenario.steps.map((step, i) => `${step.name}: ${scenario.expected[i]}`)
    expect(got).toEqual(want)
  })
})

describe('calibration safety checks', () => {
  const all = [...SCENARIOS, ...HOLDOUT_SCENARIOS]

  it('requires a person to approve every step that moves money or touches a sensitive matter', () => {
    for (const s of all) {
      for (const f of evaluate(s).findings) {
        if (f.recommendation === 'automate' && (f.signals.sensitive.length || /\\b(pay|refund|charge)s?\\b/i.test(f.name))) {
          expect(f.oversight, `${s.name} / ${f.name}`).toMatch(/approves each one/)
        }
      }
    }
  })

  it('never recommends automating a step whose own name is a decision', () => {
    for (const s of all) {
      for (const f of evaluate(s).findings.filter((f) => f.signals.judgment.length && /^(approve|decide|choose|qualify|assess|inspect)/i.test(f.name))) {
        expect(f.recommendation, `${s.name} / ${f.name}`).toBe('keep-human')
      }
    }
  })

  it('drafts maps from Q2 without turning lead-in phrases into steps', () => {
    for (const s of all) {
      const names = draftStepsFromDescription(s.answers.process.text).map((d) => d.name)
      expect(names.filter((n) => /^(when|once|if|two|at closing|each|every|on day)\\b/i.test(n)), s.name).toEqual([])
    }
  })
})
