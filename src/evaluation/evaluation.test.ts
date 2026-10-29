import { describe, expect, it } from 'vitest'
import {
  conversationReducer,
  createInitialState,
  submittedAnswers,
  type Answer,
} from '../conversation/conversationState'
import type { QuestionId } from '../conversation/questions'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { processMapReducer, SAMPLE_STEPS, type ProcessStep } from '../processMap/processMapState'
import { evaluateProcess } from './evaluateProcess'
import type { EvaluationInput } from './types'

function step(overrides: Partial<ProcessStep>): ProcessStep {
  return {
    id: overrides.id ?? `s-${Math.random().toString(36).slice(2)}`,
    name: 'Step',
    description: 'Does something.',
    responsible: 'Support Team',
    inputs: 'Something in',
    outputs: 'Something out',
    icon: 'step',
    ...overrides,
  }
}

const lowRisk: Answer = { text: '', choices: ['Low consequence'] }
const highRisk: Answer = { text: 'Money is lost.', choices: ['High consequence'] }

function evaluate(steps: ProcessStep[], answers: Partial<Record<QuestionId, Answer>> = { risk: lowRisk }) {
  const input: EvaluationInput = { businessGoal: 'Faster replies', answers, steps }
  return evaluateProcess(input)
}

describe('step classification', () => {
  it('recommends Automate for a predictable, repetitive, low-risk step', () => {
    const [finding] = evaluate([
      step({
        name: 'Log order in spreadsheet',
        description: 'Copy the order number and date from the confirmation email into the tracking sheet.',
        responsible: 'Operations Team',
        inputs: 'Order confirmation email',
        outputs: 'Row in tracking sheet',
      }),
    ]).findings
    expect(finding.recommendation).toBe('automate')
    expect(finding.confidence).toBe('high')
    expect(finding.reasoning.join(' ')).toMatch(/routine/)
    expect(finding.oversight).toBeTruthy()
  })

  it('recommends AI Assist for a step that needs interpretation', () => {
    const [finding] = evaluate([
      step({
        name: 'Classify incoming request',
        description: 'Read the email and determine the request type and urgency.',
        inputs: 'Email content',
        outputs: 'Request type and priority',
      }),
    ]).findings
    expect(finding.recommendation).toBe('ai-assist')
    expect(finding.benefit).toMatch(/pre-sort/)
    expect(finding.oversight).toMatch(/reviews/)
  })

  it('keeps a high-risk decision with a person, even when it is repetitive', () => {
    const [finding] = evaluate(
      [
        step({
          name: 'Approve refund',
          description: 'Decide whether to issue a refund for the order.',
          responsible: 'Support Manager',
          inputs: 'Order history, refund policy',
          outputs: 'Refund decision',
        }),
      ],
      { risk: highRisk },
    ).findings
    expect(finding.recommendation).toBe('keep-human')
    expect(finding.oversight).toMatch(/Support Manager/)
    expect(finding.nextAction).toMatch(/Document how the decision/)
  })

  it('does not call a step safe to automate just because it is routine when it sends things out', () => {
    const [finding] = evaluate([
      step({
        name: 'Send payment reminder',
        description: 'Send the standard reminder email to customers with overdue invoices.',
        inputs: 'Overdue invoice list',
        outputs: 'Reminder sent',
      }),
    ]).findings
    expect(finding.recommendation).toBe('automate')
    expect(finding.oversight).toMatch(/non-standard to a person before it goes out/)
    expect(finding.reasoning.join(' ')).toMatch(/person approve/)
  })

  it('separates preparing a reply (AI Assist) from approving it (human)', () => {
    const [finding] = evaluate([
      step({
        name: 'Prepare and Send Response',
        description: 'Draft a response (with approval if needed) and send it to the customer.',
        inputs: 'Customer data, request',
        outputs: 'Response sent',
      }),
    ]).findings
    expect(finding.recommendation).toBe('ai-assist')
    expect(finding.oversight).toMatch(/approves every AI-prepared output/)
    expect(finding.reasoning.join(' ')).toMatch(/decision point/)
  })

  it('marks a step with insufficient information as Investigate', () => {
    const [finding] = evaluate([step({ name: 'Handle it', description: '', inputs: '', outputs: '' })]).findings
    expect(finding.recommendation).toBe('investigate')
    expect(finding.confidence).toBe('low')
    expect(finding.missingInfo.length).toBeGreaterThanOrEqual(3)
  })

  it('marks a placeholder step as Investigate', () => {
    const [finding] = evaluate([step({ name: 'New Step' })]).findings
    expect(finding.recommendation).toBe('investigate')
    expect(finding.nextAction).toMatch(/Give this step a name/)
  })

  it('marks a step with no recognisable task as Investigate rather than guessing', () => {
    const [finding] = evaluate([step({ name: 'Widget phase', description: 'The widget phase happens.' })]).findings
    expect(finding.recommendation).toBe('investigate')
  })

  it('treats "review" in a routine step as a person checking the work, not as work for AI', () => {
    // From a real client map: "Prepare and Review invoice"
    const [finding] = evaluate([
      step({
        name: 'Prepare and review invoice',
        description: 'Prepare the invoice from the work order and check it before it goes out.',
        inputs: 'Work order\nLabor rates',
        outputs: 'Invoice',
      }),
    ]).findings
    expect(finding.recommendation).toBe('automate')
    expect(finding.oversight).toMatch(/person/)
  })

  it('recommends AI Assist for taking down details from a phone call', () => {
    const [finding] = evaluate([
      step({
        name: 'Receive service request',
        description: 'Customers call with a repair request and the office writes down their details.',
        inputs: 'Customer call',
        outputs: 'Job details recorded',
      }),
    ]).findings
    expect(finding.recommendation).toBe('ai-assist')
    expect(finding.oversight).toMatch(/never promises a price or appointment/)
    expect(finding.nextAction).toMatch(/take down each caller's details/)
  })

  it("ignores actions taken by someone else (\"a customer sends\")", () => {
    const [finding] = evaluate([
      step({ name: 'Receive Customer Email', description: 'A customer sends an email with a request or question.' }),
    ]).findings
    expect(finding.recommendation).toBe('automate')
    expect(finding.signals.consequential).toEqual([])
  })
})

describe('questionnaire answers', () => {
  it('lets the judgment answer pull a step to Keep Human', () => {
    const s = step({ name: 'Review warranty claim', description: 'Check the claim photos and warranty terms.' })
    const without = evaluate([s]).findings[0]
    const withAnswer = evaluate([s], {
      risk: lowRisk,
      judgment: { text: 'Someone has to decide on every warranty claim by looking at the photos.', choices: [] },
    }).findings[0]
    expect(without.recommendation).toBe('ai-assist')
    expect(withAnswer.recommendation).toBe('keep-human')
  })

  it('uses the friction answer to rank opportunities', () => {
    const steps = [
      step({ name: 'Receive invoice', description: 'Invoice arrives by email.', responsible: 'Email System' }),
      step({ name: 'Look up purchase order', description: 'Find the matching purchase order in the ERP.', responsible: 'ERP System' }),
    ]
    const result = evaluate(steps, {
      risk: lowRisk,
      friction: { text: 'Finding the purchase order takes forever.', choices: [] },
      impact: { text: '', choices: ['Save time'] },
    })
    expect(result.opportunities[0].name).toBe('Look up purchase order')
    expect(result.opportunities[0].impact).toBe('high')
    expect(result.opportunities[0].rationale[0]).toMatch(/matches friction/)
    expect(result.firstImprovement?.title).toMatch(/Look up purchase order/)
  })

  it('reports missing answers and lowers confidence instead of assuming', () => {
    const result = evaluate(
      [step({ name: 'Log order in spreadsheet', description: 'Copy the order into the sheet.' })],
      {},
    )
    expect(result.missingAnswers).toHaveLength(7)
    expect(result.status).toBe('partial')
    expect(result.findings[0].confidence).not.toBe('high')
    expect(result.findings[0].confidenceExplanation).toMatch(/how serious mistakes are/)
    expect(result.nextActions[0].kind).toBe('questionnaire')
    // No impact evidence yet, so the first improvement is to answer the questions, not a guess
    expect(result.firstImprovement?.kind).toBe('questionnaire')
    expect(result.openQuestions[0]).toMatch(/^Questionnaire:/)
    expect(result.goal).toEqual({ text: 'Faster replies', source: 'setup' })
  })

  it('prefers the questionnaire goal over the setup goal', () => {
    const result = evaluate([step({ name: 'Log order' })], { goal: { text: 'Cut reply time', choices: [] } })
    expect(result.goal).toEqual({ text: 'Cut reply time', source: 'questionnaire' })
  })
})

describe('process-level assessment', () => {
  it('handles an empty process map', () => {
    const result = evaluate([])
    expect(result.status).toBe('empty')
    expect(result.findings).toEqual([])
    expect(result.firstImprovement).toBeNull()
    expect(result.openQuestions[0]).toMatch(/Add them on the Process Map/)
  })

  it('produces a mixture of categories with consistent counts', () => {
    const result = evaluate([
      step({ name: 'Receive application', description: 'Application form arrives by email.', responsible: 'Email System' }),
      step({ name: 'Summarize application', description: 'Read the form and summarize the key facts.' }),
      step({ name: 'Approve loan', description: 'Decide whether to approve the loan.', responsible: 'Credit Manager' }),
      step({ name: 'Misc', description: '', inputs: '', outputs: '' }),
    ])
    expect(result.findings.map((f) => f.recommendation)).toEqual(['automate', 'ai-assist', 'keep-human', 'investigate'])
    expect(result.counts).toEqual({ automate: 1, 'ai-assist': 1, 'keep-human': 1, investigate: 1 })
    expect(result.opportunities.map((o) => o.name)).toEqual(['Receive application', 'Summarize application'])
    expect(result.nextActions.some((a) => a.kind === 'investigate')).toBe(true)
    expect(result.nextActions.some((a) => a.kind === 'human')).toBe(true)
  })

  it('reflects edits made to process steps', () => {
    const before = evaluate(SAMPLE_STEPS)
    const edited = SAMPLE_STEPS.map((s) =>
      s.id === 'step-2' ? { ...s, name: 'Approve refund request', description: 'Decide whether the refund is allowed.' } : s,
    )
    const after = evaluate(edited)
    expect(before.findings[1].recommendation).toBe('ai-assist')
    expect(after.findings[1].recommendation).toBe('keep-human')
    expect(after.counts['keep-human']).toBe(before.counts['keep-human'] + 1)
  })

  it('evaluates the sample workflow with sample answers sensibly', () => {
    const result = evaluate(SAMPLE_STEPS, SAMPLE_ANSWERS)
    const byName = Object.fromEntries(result.findings.map((f) => [f.name, f.recommendation]))
    expect(byName).toEqual({
      'Receive Customer Email': 'automate',
      'Identify and Classify Request': 'ai-assist',
      'Retrieve Customer / Order Information': 'automate',
      'Prepare and Send Response': 'ai-assist',
      'Update CRM': 'automate',
    })
    expect(result.missingAnswers).toEqual([])
    expect(result.firstImprovement?.title).toMatch(/Retrieve Customer \/ Order Information/)
    // Refund decisions are described but not on the map: surfaced, not invented
    expect(result.openQuestions.join(' ')).toMatch(/Where in the process do those decisions happen/)
    // No numerical savings claims anywhere
    expect(JSON.stringify(result)).not.toMatch(/\d+\s?%|\$\d+ (saved|savings)|hours? saved/i)
  })

  it('is deterministic', () => {
    expect(evaluate(SAMPLE_STEPS, SAMPLE_ANSWERS)).toEqual(evaluate(SAMPLE_STEPS, SAMPLE_ANSWERS))
  })
})

describe('state used by the evaluation survives navigation', () => {
  it('keeps submitted answers when moving back and editing in the questionnaire', () => {
    let state = conversationReducer(createInitialState(), { type: 'start' })
    state = conversationReducer(state, { type: 'update', id: 'goal', answer: { text: 'Faster replies', choices: [] } })
    state = conversationReducer(state, { type: 'continue' })
    state = conversationReducer(state, { type: 'update', id: 'process', answer: { text: 'Draft only', choices: [] } })
    state = conversationReducer(state, { type: 'back' })
    // The unsubmitted draft is kept but not treated as an answer
    expect(submittedAnswers(state)).toEqual({ goal: { text: 'Faster replies', choices: [] } })
    expect(state.answers.process.text).toBe('Draft only')
  })

  it('loads sample answers as a complete questionnaire', () => {
    const state = conversationReducer(createInitialState(), { type: 'load', answers: SAMPLE_ANSWERS })
    expect(state.status).toBe('complete')
    expect(Object.keys(submittedAnswers(state))).toHaveLength(7)
  })

  it('keeps process map edits in reducer state', () => {
    let map = processMapReducer({ steps: SAMPLE_STEPS, selectedId: 'step-1' }, { type: 'insert', afterId: 'step-1' })
    map = processMapReducer(map, { type: 'save', step: { ...map.steps[1], name: 'Check for spam' } })
    expect(evaluate(map.steps).findings[1].name).toBe('Check for spam')
  })
})

describe('judgment answers and routine execution', () => {
  it('does not turn executing an approved decision into a human decision', () => {
    const [finding] = evaluateProcess({
      businessGoal: '',
      answers: { risk: lowRisk, judgment: { text: 'Approving payments over $5,000.', choices: [] } },
      steps: [
        step({
          name: 'Schedule payment',
          description: 'Schedule the approved payment in the banking portal.',
          inputs: 'Approval decision',
          outputs: 'Payment scheduled',
        }),
      ],
    }).findings
    expect(finding.recommendation).toBe('automate')
    expect(finding.confidenceExplanation).toMatch(/confirm whether a decision is made here or only carried out/)
    expect(finding.reasoning.join(' ')).toMatch(/person approve/)
  })
})
