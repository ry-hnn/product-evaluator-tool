import { describe, expect, it } from 'vitest'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { evaluateProcess } from '../evaluation/evaluateProcess'
import { SAMPLE_STEPS } from '../processMap/processMapState'
import { formatReportDate, reportFileTitle, reportReadiness } from './reportModel'

const assess = (answers = {}, steps = SAMPLE_STEPS) => evaluateProcess({ businessGoal: '', answers, steps })

describe('report readiness', () => {
  it('is complete when every answer is in and every step was assessed', () => {
    expect(reportReadiness(assess(SAMPLE_ANSWERS))).toEqual({ complete: true, issues: [] })
  })

  it('is a draft, with reasons, when answers are missing', () => {
    const r = reportReadiness(assess({}))
    expect(r.complete).toBe(false)
    expect(r.issues).toEqual(['7 questionnaire answers are missing.'])
  })

  it('is a draft when steps still need detail', () => {
    const steps = [...SAMPLE_STEPS, { ...SAMPLE_STEPS[0], id: 'x', name: 'New Step', description: '', inputs: '', outputs: '' }]
    expect(reportReadiness(assess(SAMPLE_ANSWERS, steps)).issues).toEqual(['1 step needs more detail before it can be assessed.'])
  })

  it('is a draft when the map is empty', () => {
    expect(reportReadiness(assess(SAMPLE_ANSWERS, [])).issues).toContain('The process map has no steps.')
  })
})

describe('report naming', () => {
  const date = new Date(2026, 9, 18)

  it('formats a readable date', () => {
    expect(formatReportDate(date)).toBe('October 18, 2026')
  })

  it('builds a file-friendly title and marks drafts', () => {
    expect(reportFileTitle('Invoice Approval', date, true)).toBe('Invoice Approval - Process Assessment - 2026-10-18')
    expect(reportFileTitle('Invoice Approval', date, false)).toBe('Invoice Approval - Process Assessment (Draft) - 2026-10-18')
  })

  it('handles blank names and characters that file systems reject', () => {
    expect(reportFileTitle('  ', date, true)).toBe('Untitled assessment - Process Assessment - 2026-10-18')
    expect(reportFileTitle('A/B: "test"', date, true)).toBe('A-B- -test- - Process Assessment - 2026-10-18')
  })
})
