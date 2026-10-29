import type { Answer } from '../conversation/conversationState'
import { firstLine, type ProcessStep } from '../processMap/processMapState'
import {
  CAPTURE,
  CONSEQUENTIAL,
  DECISION,
  INTERPERSONAL,
  INTERPRETIVE,
  LEADING_ACTION_VERBS,
  MONEY_MOVEMENT,
  RECORD_CHANGE,
  ROUTINE,
  SENSITIVE,
  SPOKEN_CHANNEL,
  STRONG_FRICTION_LINK,
  actorType,
  findKeywords,
  hasUncertainty,
  normalize,
  quoteList,
  sharedTerms,
} from './text'
import { informationFlagsFor } from './information'
import { outcomeFitFor } from './outcomes'
import type { Confidence, InformationSources, Recommendation, RiskLevel, StepFinding, StepSignals } from './types'

/** Process-level facts from the questionnaire that every step is judged against. */
export interface StepContext {
  friction: string
  judgment: string
  risk: RiskLevel
  riskNote: string
  information: InformationSources
  outcomes: string[]
  outcomeNote: string
  /** All steps, so inputs can be traced to earlier outputs. */
  steps: ProcessStep[]
}

export function readRisk(answer: Answer | undefined): RiskLevel {
  const choice = answer?.choices[0]
  if (!choice) return 'unknown'
  if (choice.startsWith('Low')) return 'low'
  if (choice.startsWith('Moderate')) return 'moderate'
  if (choice.startsWith('High')) return 'high'
  return 'depends'
}

const PLACEHOLDER_NAME = /^(new step|untitled( step)?|step \d+)?$/i

/** "A customer sends an email" describes someone else acting, not this step. */
const EXTERNAL_ACTOR = /\b(a|the)?\s*(customer|client|vendor|supplier|user|caller)s?\s+\w+/gi

type Category = Exclude<Recommendation, 'investigate'>

interface Classification {
  recommendation: Recommendation
  reasons: string[]
  /** Evidence that weakens the recommendation (not missing fields, which are tracked separately). */
  doubts: string[]
  /** Details arrive in a conversation and are written down: AI-assisted intake. */
  intake: boolean
}

/** Why a piece of text was put in a category; each basis has its own explanation. */
type Basis = 'decision' | 'interpersonal' | 'sensitive-interpretation' | 'interpretation' | 'routine' | 'sensitive'

interface TextCategory {
  category: Category
  words: string[]
  basis: Basis
}

const words = (text: string) => normalize(text).split(' ').filter(Boolean)
const wholeWords = (text: string, set: Set<string>) => words(text).filter((w) => set.has(w))

/** Decisions made in this step. Past tense ("the approved payment") means it was decided elsewhere. */
export function decisionWords(text: string): string[] {
  return findKeywords(text, DECISION).filter((w) => !w.endsWith('ed') && w !== 'chosen')
}

/**
 * Category suggested by one piece of text, strongest first:
 * decision > person-to-person work > interpreting (sensitive → human) > routine action > sensitive subject alone.
 */
function categoryOf(text: string, isName: boolean): TextCategory | null {
  const decision = decisionWords(text)
  if (decision.length) return { category: 'keep-human', words: decision, basis: 'decision' }
  const people = wholeWords(text, INTERPERSONAL)
  if (people.length) return { category: 'keep-human', words: people, basis: 'interpersonal' }
  const sensitive = findKeywords(text, SENSITIVE)
  const interpretive = findKeywords(text, INTERPRETIVE)
  // "Prepare and review invoice": the review is a person checking routine work, not work for AI
  const reviewOnly = interpretive.every((w) => /^(review|verif)/.test(w)) && findKeywords(text, ROUTINE).length > 0
  if (interpretive.length && !reviewOnly) {
    return sensitive.length
      ? { category: 'keep-human', words: [...interpretive, ...sensitive], basis: 'sensitive-interpretation' }
      : { category: 'ai-assist', words: interpretive, basis: 'interpretation' }
  }
  // Verbs that double as nouns ("order", "email") only count when they lead a step name
  const first = words(text)[0] ?? ''
  const leading = isName && (LEADING_ACTION_VERBS.has(first) || LEADING_ACTION_VERBS.has(first.replace(/e?s$/, ''))) ? [first] : []
  const routine = [...leading, ...findKeywords(text, ROUTINE), ...findKeywords(text.replace(EXTERNAL_ACTOR, ' '), CONSEQUENTIAL)]
  if (routine.length) return { category: 'automate', words: [...new Set(routine)], basis: 'routine' }
  if (sensitive.length) return { category: 'keep-human', words: sensitive, basis: 'sensitive' }
  return null
}

const BASIS_REASON: Record<Basis, (words: string, list: string[]) => string> = {
  decision: (w) => `The step involves a decision or authorization (${w}).`,
  interpersonal: (w) => `The step is person-to-person work (${w}) that depends on relationship or presence.`,
  'sensitive-interpretation': (w) =>
    `The step means interpreting a sensitive matter (${w}). AI can summarize the information, but a person should decide.`,
  interpretation: (w, list) =>
    `The step involves reading, interpreting, or writing (${w}), so AI could ${describeAssist(list)} for a person to check.`,
  routine: (w) => `The step is routine, rule-following work (${w}).`,
  sensitive: (w) => `The step deals with a sensitive matter (${w}) without a clear routine action, so it should stay with a person.`,
}

function classify(step: ProcessStep, signals: StepSignals, missingCount: number): Classification {
  const reasons: string[] = []
  const doubts: string[] = []

  if (PLACEHOLDER_NAME.test(step.name.trim())) {
    return { recommendation: 'investigate', reasons: ['The step has no real name yet, so its purpose is unclear.'], doubts, intake: false }
  }
  if (missingCount >= 2) {
    return {
      recommendation: 'investigate',
      reasons: ['Too little is recorded about this step (description, inputs, or outputs are missing) to judge it.'],
      doubts,
      intake: false,
    }
  }

  // The step name carries the core verb; the description is supporting detail
  const fromName = categoryOf(step.name, true)
  const fromDescription = categoryOf(step.description, false)
  const primary = fromName ?? fromDescription

  if (!primary) {
    return {
      recommendation: 'investigate',
      reasons: ["The step's wording doesn't indicate whether it's routine, interpretive, or a judgment call."],
      doubts,
      intake: false,
    }
  }

  let recommendation: Recommendation = primary.category
  reasons.push(BASIS_REASON[primary.basis](quoteList(primary.words), primary.words))

  // A judgment mentioned only in the description (e.g. "with approval if needed") is an oversight point, not the task itself
  if (fromName && fromDescription && fromDescription.category !== fromName.category) {
    if (fromDescription.category === 'keep-human') {
      reasons.push(
        `The description also mentions a decision point (${quoteList(fromDescription.words)}); that part should stay with a person.`,
      )
    } else if (fromName.category === 'keep-human') {
      reasons.push(`Supporting work (${quoteList(fromDescription.words)}) can be prepared by tools, but the decision stays human.`)
    } else {
      doubts.push(
        `Mixed signals: the name suggests ${label(fromName.category)} but the description suggests ${label(fromDescription.category)}.`,
      )
    }
  }

  // The user's own answer about where judgment is needed. It can turn an interpretive step into a
  // human decision. A routine verb in the name ("Schedule the approved payment") usually means carrying
  // out a decision made elsewhere, so there it only raises a question, unless the step's own
  // description says the decision happens here ("accepts or rejects them").
  const judgmentRefs = signals.judgmentAnswerMatches
  const routineName = fromName?.category === 'automate'
  const decidedHere = decisionWords(step.description)
  if (judgmentRefs.length >= 2 && recommendation === 'ai-assist') {
    recommendation = 'keep-human'
    reasons.push(
      `Your questionnaire answer about judgment points to this step (${quoteList(judgmentRefs)}), so it should stay human-led.`,
    )
  } else if (judgmentRefs.length >= 2 && recommendation === 'automate' && decidedHere.length) {
    recommendation = 'keep-human'
    reasons.push(
      `The description says a decision is made in this step (${quoteList(decidedHere)}), and your answer about judgment points here (${quoteList(judgmentRefs)}), so it should stay human-led.`,
    )
  } else if (judgmentRefs.length && recommendation !== 'keep-human') {
    doubts.push(
      `Your answer about judgment may refer to this step (${quoteList(judgmentRefs)}); confirm whether a decision is made here${routineName ? ' or only carried out' : ''}.`,
    )
  } else if (judgmentRefs.length && recommendation === 'keep-human') {
    reasons.push(`This matches your answer about where judgment is needed (${quoteList(judgmentRefs)}).`)
  }

  // Taking down what a caller says is interpretation, not rule-following: "Customers call…; I write down their information"
  const ownText = `${step.name} ${step.description}`
  const spoken = [...new Set(wholeWords(`${ownText} ${step.inputs}`, SPOKEN_CHANNEL))]
  const captured = findKeywords(ownText, CAPTURE)
  const intake = recommendation === 'automate' && spoken.length > 0 && captured.length > 0
  if (intake) {
    recommendation = 'ai-assist'
    reasons[0] = `Details arrive in a conversation (${quoteList(spoken)}) and are written down by hand (${quoteList(captured)}). Turning what someone says into a complete record takes interpretation, which AI can do for a person to review.`
    // The routine name and the writing in the description are both explained by intake, so they don't conflict
    const mixed = doubts.findIndex((d) => d.startsWith('Mixed signals'))
    if (mixed !== -1) doubts.splice(mixed, 1)
  }

  if (signals.actor === 'system') {
    reasons.push(`It's already handled by a system ("${step.responsible}"), so the data already exists digitally; whether it can be accessed automatically still needs confirming.`)
  } else if (signals.actor === 'human' && recommendation !== 'keep-human') {
    reasons.push(`It's currently done by people ("${step.responsible}").`)
  }

  const frictionLinks = signals.frictionMatches
  if (frictionLinks.length >= STRONG_FRICTION_LINK) {
    reasons.push(`Your answer about friction mentions this step (${quoteList(frictionLinks)}).`)
  } else if (frictionLinks.length) {
    reasons.push(`Your answer about friction only loosely touches this step ("${frictionLinks[0]}").`)
  }

  if (recommendation !== 'keep-human') {
    const money = wholeWords(step.name + ' ' + step.description, MONEY_MOVEMENT)
    if (signals.sensitive.length || money.length) {
      reasons.push(
        `It involves ${money.length ? 'moving money' : 'a sensitive matter'} (${quoteList([...money, ...signals.sensitive])}): it can be prepared automatically, but a person approves each one before it is executed.`,
      )
    } else if (signals.consequential.length) {
      reasons.push(
        `It produces an action with outside consequences (${quoteList(signals.consequential)}): prepare automatically, but have a person approve before it goes out.`,
      )
    }
  }

  return { recommendation, reasons, doubts, intake }
}

function label(category: Category) {
  return { automate: 'routine work', 'ai-assist': 'interpretation', 'keep-human': 'a judgment call' }[category]
}

function describeAssist(words: string[]): string {
  const w = words.join(' ')
  const parts: string[] = []
  if (/classif|categori|triag|sort|prioriti|identif|determin/.test(w)) parts.push('pre-sort and label incoming items')
  if (/draft|writ|compos|respon|repl|answer/.test(w)) parts.push('prepare first drafts')
  if (/summar|read|review|analy|interpret|understand/.test(w)) parts.push('pull out and summarize the key details')
  if (/extract|match/.test(w)) parts.push('extract and match key fields')
  if (/research/.test(w)) parts.push('gather background information')
  if (/translat/.test(w)) parts.push('translate content')
  return parts.length ? parts.join(' and ') : 'handle the reading and first-pass interpretation'
}

function confidenceFrom(doubts: string[], recommendation: Recommendation): { confidence: Confidence; explanation: string } {
  if (recommendation === 'investigate') {
    return {
      confidence: 'low',
      explanation: 'There is not enough information to recommend a change yet. Fill in the gaps listed below first.',
    }
  }
  if (doubts.length === 0) {
    return {
      confidence: 'high',
      explanation: 'The step has a clear task description, complete details, and a known risk level, with no conflicting signals.',
    }
  }
  return {
    confidence: doubts.length === 1 ? 'medium' : 'low',
    explanation: `Lowered because: ${doubts.map((d) => d.replace(/\.$/, '')).join('; ')}.`,
  }
}

export function evaluateStep(step: ProcessStep, index: number, context: StepContext): StepFinding {
  const name = step.name.trim()
  const ownText = `${name}. ${step.description}`
  const actionText = ownText.replace(EXTERNAL_ACTOR, ' ')
  const fullText = `${ownText} ${step.inputs} ${step.outputs}`

  const signals: StepSignals = {
    routine: findKeywords(ownText, ROUTINE),
    interpretive: findKeywords(ownText, INTERPRETIVE),
    judgment: decisionWords(ownText),
    sensitive: findKeywords(ownText, SENSITIVE),
    consequential: findKeywords(actionText, CONSEQUENTIAL),
    recordChange: findKeywords(actionText, RECORD_CHANGE),
    frictionMatches: sharedTerms(context.friction, fullText),
    judgmentAnswerMatches: sharedTerms(context.judgment, ownText),
    actor: actorType(step.responsible),
  }

  // Missing details, each of which lowers confidence
  const missingInfo: string[] = []
  if (!step.description.trim()) missingInfo.push('What happens in this step (description).')
  if (!step.inputs.trim()) missingInfo.push('What information or materials the step needs (inputs).')
  if (!step.outputs.trim()) missingInfo.push('What the step produces (outputs).')
  const missingFields = missingInfo.length
  if (!step.responsible.trim()) missingInfo.push('Who or what is responsible for this step.')
  if (hasUncertainty(step.inputs)) missingInfo.push('Whether the inputs are reliably available (some are marked as uncertain).')

  const { recommendation, reasons, doubts, intake } = classify(step, signals, missingFields)

  const assessed = recommendation === 'automate' || recommendation === 'ai-assist'
  if (assessed && context.risk === 'unknown') {
    missingInfo.push('How serious mistakes are (questionnaire: "What happens if it goes wrong?").')
  }
  if (assessed && context.risk === 'depends' && !context.riskNote.trim()) {
    missingInfo.push('When mistakes are serious (you answered "It depends" without detail).')
  }
  // Q6 and Q7 run after classification: they add flags and explanations but never change the recommendation
  const informationFlags = informationFlagsFor(step, index, context.steps, context.information, recommendation)
  const outcomeFit = outcomeFitFor(recommendation, signals, fullText, context.outcomes, context.outcomeNote)

  // An input already marked uncertain ("if available") is counted once, not twice
  const sourceGaps = informationFlags
    .filter((f) => f.kind === 'unclear-sources' || (f.kind === 'not-in-sources' && !hasUncertainty(f.detail)))
    .map((f) => `unconfirmed source for ${f.detail.toLowerCase()}`)
  const allDoubts = [
    ...missingInfo.map((m) => `missing: ${m.replace(/\.$/, '').toLowerCase()}`),
    ...sourceGaps,
    ...doubts,
  ]

  const supported = outcomeFit.filter((o) => o.supported)
  if (supported.length) {
    reasons.push(`It supports outcomes you selected: ${supported.map((o) => `${o.outcome} (${o.reason})`).join('; ')}.`)
  }
  const { confidence, explanation } = confidenceFrom(allDoubts, recommendation)

  const output = firstLine(step.outputs) || 'the result'
  const highRisk = context.risk === 'high'
  const consequential = signals.consequential.length > 0
  const changesRecords = signals.recordChange.length > 0
  // Sensitive subjects and money movement always get a per-item human approval
  const needsApproval = signals.sensitive.length > 0 || wholeWords(ownText, MONEY_MOVEMENT).length > 0
  const frictionNote =
    signals.frictionMatches.length >= STRONG_FRICTION_LINK ? ' It also addresses friction you described.' : ''

  let benefit: string
  let risk: string
  let oversight: string | null
  let nextAction: string

  switch (recommendation) {
    case 'automate':
      benefit = `Removes manual handling so ${output.toLowerCase()} is produced the same way every time.${frictionNote}`
      risk = changesRecords
        ? 'Automated record changes can spread errors quietly if inputs are wrong; it needs validation rules and an audit trail.'
        : 'If inputs arrive in an unexpected format, automation can fail or misroute items; it needs exception handling.'
      if (highRisk) risk += ' You rated mistakes in this process as high consequence.'
      oversight = needsApproval
        ? 'Automation prepares it, but a person approves each one before it is executed.'
        : consequential
        ? 'Use approved templates or rules only, and route anything non-standard to a person before it goes out.'
        : highRisk
          ? 'Log every automated action, review exceptions, and spot-check results regularly.'
          : 'Monitor for failures and route exceptions to a person.'
      nextAction = `Write down the exact rules for "${name}": what triggers it, what it produces, and what counts as an exception. Then test automating it on a small set of real cases.`
      break

    case 'ai-assist': {
      const task = intake
        ? "take down each caller's details as a draft record"
        : describeAssist(signals.interpretive.length ? signals.interpretive : signals.routine)
      benefit = intake
        ? `AI can take down each caller's details (who they are, where, what's wrong and how urgent) as a draft record, so requests are captured completely even when no one is free to answer.${frictionNote}`
        : `AI can ${task}, so people start from a prepared first pass instead of from scratch.${frictionNote}`
      risk = `AI can misread or misclassify, and it may be confidently wrong${consequential ? ', which matters most for anything that leaves the business' : ''}.`
      if (highRisk) risk += ' You rated mistakes in this process as high consequence.'
      oversight = intake
        ? 'A person reviews every captured request and is alerted to anything that looks urgent. Callers can ask for a person at any time, and the AI never promises a price or appointment.'
        : consequential || needsApproval
          ? 'A person reviews and approves every AI-prepared output before it is sent or acted on.'
          : 'A person reviews AI output, at least until its accuracy has been checked on real cases.'
      nextAction = `Collect a set of real past examples of "${name}" and test whether AI can ${task} as well as your team did, with a person reviewing every output.`
      break
    }

    case 'keep-human':
      benefit =
        'Keeps accountability with a person for a decision that needs judgment. Tools can still gather the context and prepare a recommendation for them.'
      risk = 'Manual decisions can become a bottleneck and vary from person to person.'
      oversight = `The decision stays with ${step.responsible.trim() ? `"${step.responsible.trim()}"` : 'a named, accountable person'}.`
      nextAction = `Document how the decision in "${name}" is made today (criteria, limits, who can approve) so tools can prepare the information the decision-maker needs.`
      break

    case 'investigate':
      benefit = 'Clarifying this step makes it possible to evaluate it properly.'
      risk = 'Changing a step that is not well understood can create new problems elsewhere in the process.'
      oversight = null
      nextAction = PLACEHOLDER_NAME.test(name)
        ? 'Give this step a name and fill in its description, inputs, and outputs on the Process Map.'
        : `Describe what actually happens in "${name}" (who does it, what it needs, what it produces, and how decisions are made) on the Process Map.`
      break
  }

  return {
    stepId: step.id,
    stepNumber: index + 1,
    name: name || 'Untitled step',
    description: step.description.trim(),
    recommendation,
    reasoning: reasons,
    benefit,
    risk,
    oversight,
    missingInfo,
    confidence,
    confidenceExplanation: explanation,
    nextAction,
    signals,
    informationFlags,
    outcomeFit,
  }
}
