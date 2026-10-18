/**
 * Q7 rules: how an Automate or AI Assist step relates to the outcomes the user selected.
 *
 * Each rule is qualitative and based on what the step is, never on estimated
 * savings. Outcomes only feed explanations and ranking; they never change a
 * step's recommendation.
 */
import { STRONG_FRICTION_LINK, findKeywords, sharedTerms } from './text'
import type { OutcomeFit, Recommendation, StepSignals } from './types'

const CUSTOMER_FACING = /\b(customer|client|reply|replies|respon\w*|request|order|ticket|complaint|patient|guest|caller)\w*/i
const MANUAL_DATA_WORK = ['enter', 'copy', 'copie', 'record', 'log', 'updat', 'input', 'transfer', 'populat']

type Rule = (args: {
  recommendation: 'automate' | 'ai-assist'
  signals: StepSignals
  stepText: string
  note: string
}) => { supported: boolean; reason: string }

const RULES: Record<string, Rule> = {
  'Save time': ({ recommendation, signals }) => {
    if (recommendation === 'ai-assist') return { supported: true, reason: 'people start from a prepared first pass' }
    if (signals.actor !== 'system') return { supported: true, reason: 'takes routine work off people' }
    if (signals.frictionMatches.length >= STRONG_FRICTION_LINK) return { supported: true, reason: 'you described this step as slow' }
    return { supported: false, reason: 'it already runs in a system, so there is little manual time to remove' }
  },
  'Reduce cost': ({ recommendation, signals }) => {
    if (signals.actor === 'system') return { supported: false, reason: 'it already runs in a system' }
    return recommendation === 'automate'
      ? { supported: true, reason: 'less manual effort on routine work' }
      : { supported: true, reason: 'less effort per item, though review still takes time' }
  },
  'Improve quality': ({ recommendation }) =>
    recommendation === 'automate'
      ? { supported: true, reason: 'applies the same rules every time' }
      : { supported: true, reason: 'a more consistent first pass, checked by a person' },
  'Improve customer experience': ({ signals, stepText }) =>
    signals.consequential.length || CUSTOMER_FACING.test(stepText)
      ? { supported: true, reason: 'it is part of how customers are served' }
      : { supported: false, reason: 'it is an internal step with no direct customer contact' },
  'Handle more volume': ({ recommendation }) =>
    recommendation === 'automate'
      ? { supported: true, reason: 'handles more items without adding people' }
      : { supported: true, reason: 'helps people keep up, though review still grows with volume' },
  'Reduce errors': ({ recommendation, stepText }) => {
    if (recommendation === 'ai-assist') {
      return { supported: false, reason: 'AI output can be wrong, so it only reduces errors if every output is reviewed' }
    }
    return findKeywords(stepText, MANUAL_DATA_WORK).length
      ? { supported: true, reason: 'removes manual re-keying and copying' }
      : { supported: true, reason: 'follows the same rules every time' }
  },
  'Something else': ({ note, stepText }) => {
    if (!note.trim()) return { supported: false, reason: "you didn't describe what else matters" }
    const shared = sharedTerms(note, stepText)
    return shared.length
      ? { supported: true, reason: `matches "${shared[0]}" in what you described` }
      : { supported: false, reason: "your description doesn't clearly relate to this step" }
  },
}

export function outcomeFitFor(
  recommendation: Recommendation,
  signals: StepSignals,
  stepText: string,
  outcomes: string[],
  note: string,
): OutcomeFit[] {
  if (recommendation !== 'automate' && recommendation !== 'ai-assist') return []
  return outcomes
    .filter((outcome) => RULES[outcome])
    .map((outcome) => ({ outcome, ...RULES[outcome]({ recommendation, signals, stepText, note }) }))
}
