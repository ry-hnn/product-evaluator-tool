import { describe, expect, it } from 'vitest'
import { conversationReducer, createInitialState, submittedAnswers, type Answer } from '../conversation/conversationState'
import type { QuestionId } from '../conversation/questions'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { SAMPLE_STEPS, type ProcessStep } from '../processMap/processMapState'
import { evaluateProcess } from './evaluateProcess'

let n = 0
function step(overrides: Partial<ProcessStep>): ProcessStep {
  return {
    id: `s${n++}`,
    name: 'Step',
    description: 'Does something.',
    responsible: 'Operations Team',
    inputs: '',
    outputs: 'Something out',
    icon: 'step',
    ...overrides,
  }
}

const text = (t: string): Answer => ({ text: t, choices: [] })
const outcomes = (...choices: string[]): Answer => ({ text: '', choices })
const lowRisk: Answer = { text: '', choices: ['Low consequence'] }

function evaluate(steps: ProcessStep[], answers: Partial<Record<QuestionId, Answer>>) {
  return evaluateProcess({ businessGoal: '', answers: { risk: lowRisk, ...answers }, steps })
}

const flagsOf = (result: ReturnType<typeof evaluate>, i: number) => result.findings[i].informationFlags.map((f) => f.kind)

// A small invoice process used across the Q6 tests
const invoiceSteps = [
  step({
    name: 'Receive invoice',
    description: 'Invoice arrives in the AP inbox.',
    responsible: 'Email System',
    inputs: 'Invoice email',
    outputs: 'Invoice PDF',
  }),
  step({
    name: 'Enter invoice data',
    description: 'Copy the invoice number and amount into QuickBooks.',
    inputs: 'Invoice PDF',
    outputs: 'Invoice record',
  }),
  step({
    name: 'Match invoice to purchase order',
    description: 'Find the purchase order in the ERP and compare it with the invoice record in QuickBooks.',
    inputs: 'Invoice record, purchase order, receiving report',
    outputs: 'Matched invoice',
  }),
  step({
    name: 'Approve payment',
    description: 'Decide whether to approve payment.',
    responsible: 'Finance Manager',
    inputs: 'Matched invoice',
    outputs: 'Approval decision',
  }),
]

describe('Q6: information and systems', () => {
  it('raises no source flags when every input is listed or produced by an earlier step', () => {
    const result = evaluate(invoiceSteps, {
      information: text('Invoice emails, purchase orders and receiving reports from the ERP, and invoice records in QuickBooks.'),
    })
    expect(result.informationSources.status).toBe('clear')
    for (let i = 0; i < invoiceSteps.length; i++) {
      expect(flagsOf(result, i)).not.toContain('not-in-sources')
    }
  })

  it("flags an input that isn't in the listed sources, with the evidence, without changing the recommendation", () => {
    const listed = evaluate(invoiceSteps, {
      information: text('Invoice emails, purchase orders and receiving reports from the ERP, and invoice records in QuickBooks.'),
    })
    const missing = evaluate(invoiceSteps, {
      information: text('Invoice emails and purchase orders from the ERP, and invoice records in QuickBooks.'),
    })
    const flag = missing.findings[2].informationFlags.find((f) => f.kind === 'not-in-sources')
    expect(flag?.detail).toBe('receiving report')
    expect(flag?.message).toMatch(/isn't among the information sources you listed/)
    expect(missing.findings[2].recommendation).toBe(listed.findings[2].recommendation)
    expect(missing.openQuestions.join(' ')).toMatch(/where does "receiving report" come from/)
    expect(missing.risks.join(' ')).toMatch(/Some inputs aren't in the information sources you listed \(step 3\)/)
    const opportunity = missing.opportunities.find((o) => o.name === 'Match invoice to purchase order')
    expect(opportunity?.feasibility).toBe('low')
  })

  it('recognizes the same information under a different name', () => {
    // From a real client: the answer lists "what is wrong with the equipment" and "the technician's notes"
    const result = evaluate(
      [
        step({ name: 'Log the request', inputs: 'Issue description', outputs: 'Job record' }),
        step({ name: 'Prepare invoice', inputs: 'Work performed\nParts pricing', outputs: 'Invoice' }),
        step({ name: 'Check the warranty', inputs: 'Warranty card', outputs: 'Warranty status' }),
      ],
      {
        information: text(
          "What is wrong with the equipment, the technician's notes, and our parts prices. Most of this is in emails or our accounting software.",
        ),
      },
    )
    expect(flagsOf(result, 0)).not.toContain('not-in-sources')
    expect(flagsOf(result, 1)).not.toContain('not-in-sources')
    // Information that genuinely isn't listed is still flagged
    expect(flagsOf(result, 2)).toContain('not-in-sources')
  })

  it('treats outputs of earlier steps as available inputs', () => {
    const result = evaluate(invoiceSteps, { information: text('Invoice emails and purchase orders from the ERP.') })
    // "Invoice PDF" is produced by step 1, so step 2 is not flagged for it
    expect(flagsOf(result, 1)).not.toContain('not-in-sources')
  })

  it('flags steps for confirmation when the answer is vague, and invents no systems', () => {
    const result = evaluate(invoiceSteps, { information: text('Various stuff, it depends.') })
    expect(result.informationSources.status).toBe('unclear')
    expect(result.informationSources.systems).toEqual([])
    expect(flagsOf(result, 1)).toContain('unclear-sources')
    expect(flagsOf(result, 1)).not.toContain('integration')
    // Keep Human steps aren't change candidates, so they aren't flagged
    expect(result.findings[3].recommendation).toBe('keep-human')
    expect(flagsOf(result, 3)).toEqual([])
    expect(result.risks.join(' ')).toMatch(/Information sources are unclear/)
    expect(result.openQuestions).toContain('Which specific systems, documents, or people does this process get its information from?')
    expect(result.findings[1].confidence).not.toBe('high')
  })

  it('only reports systems the user actually named', () => {
    const result = evaluate(invoiceSteps, {
      information: text('Invoices come from the AP inbox; purchase orders live in the ERP and invoice records in QuickBooks.'),
    })
    expect(result.informationSources.systems).toEqual(['AP inbox', 'ERP', 'QuickBooks'])
    expect(evaluate(invoiceSteps, { information: text('Invoice emails, purchase orders, receiving reports.') }).informationSources.systems).toEqual([])
  })

  it('flags integration dependencies and fragmentation on the steps that touch named systems', () => {
    const result = evaluate(invoiceSteps, {
      information: text('Invoices, purchase orders and receiving reports. Purchase orders are in the ERP and invoice records in QuickBooks.'),
    })
    const match = result.findings[2]
    expect(match.informationFlags.filter((f) => f.kind === 'integration').map((f) => f.detail)).toEqual(['ERP', 'QuickBooks'])
    expect(flagsOf(result, 2)).toContain('fragmented')
    expect(result.opportunities.find((o) => o.stepNumber === 3)?.feasibility).toBe('medium')
    expect(result.risks.join(' ')).toMatch(/spread across separate places \(ERP, QuickBooks\)/)
    const access = result.openQuestions.find((q) => q.includes('accessed programmatically'))
    expect(access).toMatch(/Email System/)
    expect(access).toMatch(/ERP/)
    expect(access).toMatch(/QuickBooks/)
  })

  it('uses a stated fragmentation phrase as evidence and asks which systems rather than guessing', () => {
    const result = evaluate(invoiceSteps, {
      information: text('Invoices and purchase orders, but the data is spread across several spreadsheets.'),
    })
    expect(result.informationSources.fragmentation).toBe('spread across several spreadsheets')
    expect(result.risks.join(' ')).toMatch(/"spread across several spreadsheets"/)
    expect(result.openQuestions.join(' ')).toMatch(/Which systems or places is it spread across/)
  })

  it('does nothing when Q6 is unanswered (beyond listing it as missing)', () => {
    const result = evaluate(invoiceSteps, {})
    expect(result.informationSources.status).toBe('unanswered')
    expect(result.findings.every((f) => f.informationFlags.length === 0)).toBe(true)
    expect(result.missingAnswers.map((m) => m.id)).toContain('information')
  })

  it('ignores Q6 text that was typed but never submitted', () => {
    let state = conversationReducer(createInitialState(), { type: 'start' })
    for (const id of ['goal', 'process', 'friction', 'judgment'] as const) {
      state = conversationReducer(state, { type: 'update', id, answer: text('Some answer') })
      state = conversationReducer(state, { type: 'continue' })
    }
    state = conversationReducer(state, { type: 'update', id: 'risk', answer: lowRisk })
    state = conversationReducer(state, { type: 'continue' })
    state = conversationReducer(state, { type: 'update', id: 'information', answer: text('Various stuff.') })
    // Not submitted: the user moved on without pressing Continue
    const result = evaluateProcess({ businessGoal: '', answers: submittedAnswers(state), steps: invoiceSteps })
    expect(result.informationSources.status).toBe('unanswered')
    expect(result.findings.every((f) => f.informationFlags.length === 0)).toBe(true)
  })
})

describe('Q7: business outcomes', () => {
  // A system-run routine step and a manual interpretive step
  const routine = step({
    name: 'Receive invoice',
    description: 'Invoice arrives in the AP inbox.',
    responsible: 'Email System',
    inputs: 'Invoice email',
    outputs: 'Invoice PDF',
  })
  const interpretive = step({
    name: 'Summarize flagged invoices',
    description: 'Read flagged invoices and summarize the issue for the finance team.',
    responsible: 'Operations Team',
    inputs: 'Flagged invoice',
    outputs: 'Exception summary',
  })

  it('changes the ranking based on the outcomes selected, without changing any recommendation', () => {
    const errors = evaluate([routine, interpretive], { impact: outcomes('Reduce errors') })
    const time = evaluate([routine, interpretive], { impact: outcomes('Save time') })
    expect(errors.opportunities.map((o) => o.name)).toEqual(['Receive invoice', 'Summarize flagged invoices'])
    expect(time.opportunities.map((o) => o.name)).toEqual(['Summarize flagged invoices', 'Receive invoice'])
    expect(errors.findings.map((f) => f.recommendation)).toEqual(time.findings.map((f) => f.recommendation))
  })

  it('explains how a ranked opportunity supports the selected outcomes', () => {
    const result = evaluate([interpretive], { impact: outcomes('Save time', 'Reduce errors') })
    const [opportunity] = result.opportunities
    const outcomeLine = opportunity.rationale.find((r) => r.startsWith('Outcomes:'))
    expect(outcomeLine).toMatch(/supports Save time \(people start from a prepared first pass\)/)
    expect(outcomeLine).toMatch(/doesn't clearly support Reduce errors \(AI output can be wrong/)
    expect(result.findings[0].reasoning.join(' ')).toMatch(/It supports outcomes you selected: Save time/)
  })

  it('keeps outcome fit unknown when no outcomes are selected', () => {
    const result = evaluate([routine, interpretive], {})
    expect(result.selectedOutcomes).toEqual([])
    expect(result.opportunities.every((o) => o.impact === 'unknown')).toBe(true)
    expect(result.opportunities[0].rationale).toContain('Outcomes: none selected, so fit with your goals is unknown.')
    expect(result.findings.every((f) => f.outcomeFit.length === 0)).toBe(true)
  })

  it('rates impact low when selected outcomes are not supported', () => {
    const result = evaluate([routine], { impact: outcomes('Reduce cost') })
    expect(result.opportunities[0].impact).toBe('low')
    expect(result.opportunities[0].rationale[0]).toMatch(/doesn't clearly support any of the outcomes you selected/)
  })

  it('matches "Something else" against the user\'s own description', () => {
    const matched = evaluate([interpretive], { impact: { text: 'Fewer flagged invoices reaching finance', choices: ['Something else'] } })
    const unmatched = evaluate([interpretive], { impact: { text: 'Better morale', choices: ['Something else'] } })
    expect(matched.findings[0].outcomeFit[0]).toMatchObject({ supported: true })
    expect(unmatched.findings[0].outcomeFit[0]).toMatchObject({ supported: false })
    expect(unmatched.opportunities[0].impact).toBe('low')
  })

  it('ignores the Q7 note unless "Something else" is selected', () => {
    const result = evaluate([interpretive], { impact: { text: 'flagged invoices', choices: ['Reduce cost'] } })
    expect(result.findings[0].outcomeFit.map((o) => o.outcome)).toEqual(['Reduce cost'])
  })

  it('makes no numerical claims in outcome explanations', () => {
    const all = outcomes('Save time', 'Reduce cost', 'Improve quality', 'Improve customer experience', 'Handle more volume', 'Reduce errors')
    const result = evaluate(SAMPLE_STEPS, { ...SAMPLE_ANSWERS, impact: all })
    const textOut = JSON.stringify([result.findings.map((f) => f.outcomeFit), result.opportunities.map((o) => o.rationale)])
    expect(textOut).not.toMatch(/\d/)
  })
})

describe('safety is unaffected by Q6 and Q7', () => {
  const risky = [
    step({ name: 'Approve refund', description: 'Decide whether to refund the order.', responsible: 'Support Manager', inputs: 'Order', outputs: 'Decision' }),
    step({
      name: 'Prepare and Send Response',
      description: 'Draft a response and send it to the customer.',
      responsible: 'Support Team',
      inputs: 'Order',
      outputs: 'Response sent',
    }),
  ]
  const variations: Partial<Record<QuestionId, Answer>>[] = [
    {},
    { impact: outcomes('Save time', 'Reduce cost', 'Handle more volume') },
    { information: text('Orders from Shopify and the CRM.'), impact: outcomes('Improve customer experience') },
    { information: text('Various stuff.') },
  ]

  it('keeps the same recommendation and approval requirements whatever Q6 and Q7 say', () => {
    for (const answers of variations) {
      const [approve, respond] = evaluate(risky, answers).findings
      expect(approve.recommendation).toBe('keep-human')
      expect(approve.outcomeFit).toEqual([])
      expect(respond.recommendation).toBe('ai-assist')
      expect(respond.oversight).toMatch(/approves every AI-prepared output/)
    }
  })

  it('never ranks a Keep Human step as an opportunity, even when outcomes favor it', () => {
    const result = evaluate(risky, { impact: outcomes('Save time', 'Reduce cost') })
    expect(result.opportunities.map((o) => o.name)).toEqual(['Prepare and Send Response'])
  })

  it('still evaluates the demo workflow the same way', () => {
    const result = evaluate(SAMPLE_STEPS, SAMPLE_ANSWERS)
    expect(result.findings.map((f) => f.recommendation)).toEqual(['automate', 'ai-assist', 'automate', 'ai-assist', 'automate'])
    expect(result.firstImprovement?.title).toMatch(/Retrieve Customer \/ Order Information/)
    expect(result.openQuestions.join(' ')).toMatch(/Can Email System and CRM System be accessed programmatically/)
  })
})
