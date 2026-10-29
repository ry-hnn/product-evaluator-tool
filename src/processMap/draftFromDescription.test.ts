import { describe, expect, it } from 'vitest'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { evaluateProcess } from '../evaluation/evaluateProcess'
import { MAX_DRAFT_STEPS, draftStepsFromDescription } from './draftFromDescription'

let n = 0
const draft = (text: string) => draftStepsFromDescription(text, () => `id-${n++}`)
const names = (text: string) => draft(text).map((s) => s.name)

describe('drafting process steps from the Q2 answer', () => {
  it('splits sentences and comma-separated actions into steps', () => {
    expect(names(SAMPLE_ANSWERS.process.text)).toEqual([
      'Email the support inbox',
      'Read it',
      'Work out what kind of request it is',
      'Look up the customer and their order in the CRM',
      'Write a reply',
      'Log the conversation in the CRM',
    ])
  })

  it('splits on a new person acting and on "then"', () => {
    const steps = draft(
      'Invoices arrive by email in the AP inbox. Someone copies the details into QuickBooks, matches each invoice to the purchase order in the ERP, the finance manager approves payment, and then payment is scheduled.',
    )
    expect(steps.map((s) => s.name)).toEqual([
      'Invoices arrive by email in the AP inbox',
      'Copy the details into QuickBooks',
      'Match each invoice to the purchase order in the ERP',
      'Approve payment',
      'Payment is scheduled',
    ])
    expect(steps[3].responsible).toBe('Finance manager')
  })

  it('starts a new step when someone new acts after a comma', () => {
    expect(
      names(
        'Invoices arrive by email, someone enters them into the accounting system, matches them to purchase orders, the finance manager approves payment, then payment is scheduled.',
      ),
    ).toEqual([
      'Invoices arrive by email',
      'Enter them into the accounting system',
      'Match them to purchase orders',
      'Approve payment',
      'Payment is scheduled',
    ])
  })

  it('keeps lead-ins like "When…" or "Two days before" as context, not as steps', () => {
    const steps = draft(
      "When a candidate accepts the offer, HR sends the contract for signature. Two days before, we send a reminder text. Each morning the owner compares the counts to the par levels.",
    )
    expect(steps.map((s) => s.name)).toEqual([
      'Send the contract for signature',
      'Send a reminder text',
      'Compare the counts to the par levels',
    ])
    expect(steps[0].description).toBe('When a candidate accepts the offer, HR sends the contract for signature.')
    expect(steps[2].description).toBe('Each morning, the owner compares the counts to the par levels.')
  })

  it('finds who does the work in more ways of phrasing it', () => {
    const steps = draft(
      "The employee's manager must approve access to finance systems. Patients call or book online. IT reviews who still needs access. HR then checks the paperwork.",
    )
    expect(steps.map((s) => [s.name, s.responsible])).toEqual([
      ['Approve access to finance systems', "Employee's manager"],
      ['Call or book online', 'Patients'],
      ['Review who still needs access', 'IT'],
      ['Check the paperwork', 'HR'],
    ])
  })

  it('uses the base verb after "and" and trims names that end mid-phrase', () => {
    expect(names('The property manager checks the work was done and pays the invoice.')).toEqual([
      'Check the work was done and pay the invoice',
    ])
    expect(names('The owner places orders with three suppliers by phone or on their websites.')[0]).toBe(
      'Place orders with three suppliers by phone',
    )
  })

  it('does not split a list of channels into steps', () => {
    expect(names('Tenants report issues by phone, email or text.')).toEqual(['Report issues by phone, email or text'])
  })

  it('handles numbered and bulleted lists', () => {
    expect(names('1. Receive the order\n2) Check stock levels\n- Pack and ship the order\n• Send tracking details')).toEqual([
      'Receive the order',
      'Check stock levels',
      'Pack and ship the order',
      'Send tracking details',
    ])
  })

  it('splits on semicolons and sequence words, but not inside a list of things', () => {
    expect(
      names('We collect purchase orders, invoices, and receipts, then the accountant reviews them; finally the owner signs off on the totals.'),
    ).toEqual(['Collect purchase orders, invoices, and receipts', 'Review them', 'Sign off on the totals'])
  })

  it('fills Responsible only when the answer names someone', () => {
    const steps = draft('Someone checks the form. The office manager approves it. HR creates their accounts.')
    expect(steps.map((s) => s.responsible)).toEqual(['', 'Office manager', 'HR'])
  })

  it('keeps the original wording as the description and never invents inputs or outputs', () => {
    const steps = draft('The accountant reconciles the bank statement against the ledger.')
    expect(steps[0].description).toBe('The accountant reconciles the bank statement against the ledger.')
    expect(steps.every((s) => s.inputs === '' && s.outputs === '')).toBe(true)
  })

  it('shortens long step names but keeps the full description', () => {
    const [step] = draft('Someone carefully reviews every single line of the very long supplier contract for unusual payment terms.')
    expect(step.name.split(' ').length).toBeLessThanOrEqual(10)
    expect(step.description).toMatch(/unusual payment terms\.$/)
  })

  it('returns no steps for an empty or too-short answer', () => {
    expect(draft('')).toEqual([])
    expect(draft('   ')).toEqual([])
    expect(draft('Emails.')).toEqual([])
  })

  it(`stops at ${MAX_DRAFT_STEPS} steps`, () => {
    const long = Array.from({ length: 20 }, (_, i) => `Someone checks item ${i + 1}.`).join(' ')
    expect(draft(long)).toHaveLength(MAX_DRAFT_STEPS)
  })

  it('gives every step a unique id and is deterministic apart from ids', () => {
    const a = draftStepsFromDescription(SAMPLE_ANSWERS.process.text)
    const b = draftStepsFromDescription(SAMPLE_ANSWERS.process.text)
    expect(new Set([...a, ...b].map((s) => s.id)).size).toBe(a.length * 2)
    expect(a.map(({ id: _, ...rest }) => rest)).toEqual(b.map(({ id: _, ...rest }) => rest))
  })

  it('produces steps the evaluation treats as needing detail, not as finished', () => {
    const steps = draft(SAMPLE_ANSWERS.process.text)
    const result = evaluateProcess({ businessGoal: '', answers: SAMPLE_ANSWERS, steps })
    // Inputs and outputs are blank on purpose, so each step asks for them rather than being guessed
    expect(result.findings.every((f) => f.missingInfo.some((m) => /inputs/.test(m)))).toBe(true)
    expect(result.counts.investigate).toBe(steps.length)
  })

  it('names steps cleanly from a real client answer', () => {
    // Residential HVAC client: frequency words, a "when…" condition, a second action after ", and", and a long name
    const steps = draft(
      "Customers usually call us or email when they need a repair. I write down their information or leave the email in our inbox, then figure out which technician can take the job. The technician visits the customer and writes down what was done and any parts used. Sometimes they text me the details, and sometimes I get a paper work order at the end of the day. I use that information to prepare an invoice in our accounting software and email it to the customer. If payment doesn't come in, I have to remember to follow up.",
    )
    expect(steps.map((s) => s.name)).toEqual([
      'Call us or email',
      'Write down their information or leave the email',
      'Figure out which technician can take the job',
      'Visit the customer and write down what was done',
      'Text me the details',
      'Use that information to prepare an invoice',
      'Follow up',
    ])
    expect(steps[0].responsible).toBe('Customers')
    // The user's full sentence is kept as the description
    expect(steps[4].description).toBe('Sometimes they text me the details, and sometimes I get a paper work order at the end of the day.')
  })
})
