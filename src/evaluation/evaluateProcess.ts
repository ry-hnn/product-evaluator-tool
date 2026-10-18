import { QUESTIONS } from '../conversation/questions'
import { evaluateStep, readRisk, type StepContext } from './evaluateStep'
import { readInformationSources } from './information'
import { STRONG_FRICTION_LINK, joinList, quoteList } from './text'
import type {
  Confidence,
  EvaluationInput,
  Feasibility,
  Impact,
  MissingAnswer,
  NextAction,
  Opportunity,
  ProcessAssessment,
  Recommendation,
  RiskLevel,
  StepFinding,
} from './types'

export const RECOMMENDATION_ORDER: Recommendation[] = ['automate', 'ai-assist', 'keep-human', 'investigate']

/*
 * Opportunity ranking
 * -------------------
 * Automate and AI Assist steps are ranked by these criteria, in order; a later
 * criterion only breaks ties in the earlier ones. Each level has a defined
 * meaning, and none of them predicts savings or business outcomes.
 *
 * 1. Impact      high    = your friction answer shares 2+ specific terms with the step
 *                medium  = it supports at least one outcome you selected (Q7),
 *                          or your friction answer shares one term (a weak link)
 *                low     = you selected outcomes, but the step supports none of them
 *                unknown = no friction link and no outcomes selected
 *    Within the same impact level, more shared friction terms rank first, then
 *    more supported outcomes.
 * 2. Confidence  high / medium / low, from how complete the evidence is
 * 3. Feasibility high    = Automate with defined inputs and outputs and no
 *                          unconfirmed system access
 *                medium  = AI Assist (needs a review loop), or relies on a system
 *                          whose access you haven't confirmed (Q6)
 *                low     = inputs or outputs missing or uncertain, or an input
 *                          isn't in the information sources you listed (Q6)
 * 4. Risk        lower process risk first; steps that send or change things
 *                outside the business count as one level riskier
 * 5. Process order, earlier steps first
 */
const IMPACT_RANK: Record<Impact, number> = { high: 0, medium: 1, unknown: 2, low: 3 }
const CONFIDENCE_RANK: Record<Confidence, number> = { high: 0, medium: 1, low: 2 }
const FEASIBILITY_RANK: Record<Feasibility, number> = { high: 0, medium: 1, low: 2 }
const RISK_RANK: Record<RiskLevel, number> = { low: 0, moderate: 1, depends: 2, unknown: 2, high: 3 }

const supportedOutcomes = (finding: StepFinding) => finding.outcomeFit.filter((o) => o.supported)

function impactOf(finding: StepFinding, outcomesSelected: boolean): Impact {
  const links = finding.signals.frictionMatches.length
  if (links >= STRONG_FRICTION_LINK) return 'high'
  if (links === 1 || supportedOutcomes(finding).length) return 'medium'
  // Without selected outcomes we don't know the user's goals, so we don't guess
  return outcomesSelected ? 'low' : 'unknown'
}

function feasibilityOf(finding: StepFinding): Feasibility {
  const detailsGap = finding.missingInfo.some((m) => /inputs|outputs|uncertain/.test(m))
  const sourceGap = finding.informationFlags.some((f) => f.kind === 'not-in-sources' || f.kind === 'unclear-sources')
  if (detailsGap || sourceGap) return 'low'
  const unconfirmedAccess = finding.informationFlags.some((f) => f.kind === 'integration')
  return finding.recommendation === 'automate' && !unconfirmedAccess ? 'high' : 'medium'
}

function stepRisk(finding: StepFinding, processRisk: RiskLevel): RiskLevel {
  if (!finding.signals.consequential.length) return processRisk
  return processRisk === 'low' ? 'moderate' : processRisk === 'moderate' ? 'high' : processRisk
}

function rationaleFor(o: Omit<Opportunity, 'rationale'>, finding: StepFinding, selectedOutcomes: string[]): string[] {
  const links = finding.signals.frictionMatches
  const supported = supportedOutcomes(finding)
  const impact = {
    high: `Impact: high. It matches friction you described (${quoteList(links)}).`,
    medium:
      links.length === 1 && !supported.length
        ? `Impact: medium. Your friction answer only loosely touches this step ("${links[0]}").`
        : 'Impact: medium. It supports outcomes you selected, but you did not single it out as a problem.',
    low: "Impact: low. It doesn't clearly support any of the outcomes you selected.",
    unknown: 'Impact: unknown. Describe the friction and the outcomes that matter in the questionnaire to rank this better.',
  }[o.impact]

  let outcomes: string
  if (!selectedOutcomes.length) {
    outcomes = 'Outcomes: none selected, so fit with your goals is unknown.'
  } else {
    const parts: string[] = []
    if (supported.length) parts.push(`supports ${supported.map((f) => `${f.outcome} (${f.reason})`).join('; ')}`)
    const unsupported = finding.outcomeFit.filter((f) => !f.supported)
    if (unsupported.length) parts.push(`doesn't clearly support ${unsupported.map((f) => `${f.outcome} (${f.reason})`).join('; ')}`)
    outcomes = `Outcomes: ${parts.join('. It ')}.`
  }

  const access = finding.informationFlags.filter((f) => f.kind === 'integration').map((f) => f.detail)
  const feasibility = {
    high: 'Feasibility: high. Rule-based work with defined inputs and outputs.',
    medium: access.length
      ? `Feasibility: medium. Depends on access to ${access.join(' and ')}, which isn't confirmed yet.`
      : 'Feasibility: medium. Needs a human review loop or some setup before it can run reliably.',
    low: finding.informationFlags.some((f) => f.kind === 'not-in-sources' || f.kind === 'unclear-sources')
      ? "Feasibility: low. Some of the information it needs isn't confirmed to be available."
      : 'Feasibility: low. Inputs or outputs are missing or uncertain.',
  }[o.feasibility]
  const risk = {
    low: 'Risk: low.',
    moderate: 'Risk: moderate.',
    high: 'Risk: high. Safeguards must be in place before rollout.',
    depends: 'Risk: depends on the situation.',
    unknown: 'Risk: not yet known.',
  }[o.risk]
  return [impact, outcomes, `Evidence: ${o.confidence} confidence.`, feasibility, risk]
}

function prioritize(findings: StepFinding[], processRisk: RiskLevel, selectedOutcomes: string[]): Opportunity[] {
  return findings
    .filter((f): f is StepFinding & { recommendation: 'automate' | 'ai-assist' } =>
      f.recommendation === 'automate' || f.recommendation === 'ai-assist',
    )
    .map((f) => {
      const base = {
        stepId: f.stepId,
        stepNumber: f.stepNumber,
        name: f.name,
        recommendation: f.recommendation,
        impact: impactOf(f, selectedOutcomes.length > 0),
        feasibility: feasibilityOf(f),
        risk: stepRisk(f, processRisk),
        confidence: f.confidence,
      }
      return {
        ...base,
        rationale: rationaleFor(base, f, selectedOutcomes),
        frictionLinks: f.signals.frictionMatches.length,
        outcomeLinks: supportedOutcomes(f).length,
      }
    })
    .sort(
      (a, b) =>
        IMPACT_RANK[a.impact] - IMPACT_RANK[b.impact] ||
        b.frictionLinks - a.frictionLinks ||
        b.outcomeLinks - a.outcomeLinks ||
        CONFIDENCE_RANK[a.confidence] - CONFIDENCE_RANK[b.confidence] ||
        FEASIBILITY_RANK[a.feasibility] - FEASIBILITY_RANK[b.feasibility] ||
        RISK_RANK[a.risk] - RISK_RANK[b.risk] ||
        a.stepNumber - b.stepNumber,
    )
    .map(({ frictionLinks: _f, outcomeLinks: _o, ...o }) => o)
}

function excerpt(text: string, max = 160) {
  const clean = text.trim().replace(/\s+/g, ' ')
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean
}

export function evaluateProcess(input: EvaluationInput): ProcessAssessment {
  const { answers, steps } = input
  const text = (id: keyof typeof answers) => answers[id]?.text.trim() ?? ''

  const missingAnswers: MissingAnswer[] = QUESTIONS.filter((q) => !answers[q.id]).map((q) => ({
    id: q.id,
    label: q.summary,
  }))

  const processRisk = readRisk(answers.risk)
  const informationSources = readInformationSources(answers.information)
  const selectedOutcomes = answers.impact?.choices ?? []
  // The free-text note on Q7 only describes "Something else"
  const outcomeNote = selectedOutcomes.includes('Something else') ? text('impact') : ''

  const goalAnswer = text('goal')
  const goal = goalAnswer
    ? { text: goalAnswer, source: 'questionnaire' as const }
    : input.businessGoal.trim()
      ? { text: input.businessGoal.trim(), source: 'setup' as const }
      : null

  const counts = Object.fromEntries(RECOMMENDATION_ORDER.map((r) => [r, 0])) as Record<Recommendation, number>
  const base = {
    goal,
    processDescription: text('process') || null,
    processRisk,
    informationSources,
    selectedOutcomes,
    missingAnswers,
  }

  if (steps.length === 0) {
    return {
      ...base,
      status: 'empty',
      stepCount: 0,
      counts,
      findings: [],
      bottlenecks: [],
      opportunities: [],
      risks: [],
      firstImprovement: null,
      nextActions: [],
      openQuestions: ['What are the steps of this process? Add them on the Process Map.'],
    }
  }

  const context: StepContext = {
    friction: text('friction'),
    judgment: text('judgment'),
    risk: processRisk,
    riskNote: processRisk === 'unknown' ? '' : text('risk'),
    information: informationSources,
    outcomes: selectedOutcomes,
    outcomeNote,
    steps,
  }
  const findings = steps.map((step, i) => evaluateStep(step, i, context))
  findings.forEach((f) => counts[f.recommendation]++)

  // Bottlenecks: what the user said hurts, tied to the steps it touches
  const bottlenecks: string[] = []
  const frictionSteps = findings.filter((f) => f.signals.frictionMatches.length >= STRONG_FRICTION_LINK)
  if (context.friction) {
    bottlenecks.push(`In your words: "${excerpt(context.friction)}"`)
    if (frictionSteps.length) {
      bottlenecks.push(
        `This friction shows up in ${frictionSteps.map((f) => `step ${f.stepNumber} (${f.name})`).join(', ')}.`,
      )
    } else {
      bottlenecks.push("The friction you described doesn't clearly match any step on the map. A step may be missing or named differently.")
    }
  }
  const manualRoutine = findings.filter((f) => f.recommendation === 'automate' && f.signals.actor === 'human')
  for (const f of manualRoutine) {
    bottlenecks.push(`Step ${f.stepNumber} (${f.name}) is routine work currently done by hand.`)
  }
  const approvals = findings.filter((f) => f.recommendation === 'keep-human')
  if (approvals.length) {
    bottlenecks.push(
      `Human decision points (${approvals.map((f) => `step ${f.stepNumber}`).join(', ')}) can queue up work if the people involved are busy.`,
    )
  }

  const opportunities = prioritize(findings, processRisk, selectedOutcomes)

  // Risks and dependencies
  const risks: string[] = []
  if (processRisk === 'high' || processRisk === 'moderate') {
    const note = text('risk')
    risks.push(`You rated mistakes in this process as ${processRisk} consequence${note ? `: "${excerpt(note, 120)}"` : '.'}`)
  } else if (processRisk === 'depends') {
    risks.push('Consequences of mistakes vary by situation, so safeguards need to cover the worst case.')
  }
  const systems = [...new Set(findings.filter((f) => f.signals.actor === 'system').map((f) => steps[f.stepNumber - 1].responsible.trim()))]
  const automatedSystemSteps = findings.filter((f) => f.recommendation !== 'keep-human' && f.signals.actor === 'system')
  if (systems.length && automatedSystemSteps.length) {
    risks.push(`Automation depends on reliable access to ${systems.join(', ')} (for example an API or export). Confirm this before building anything.`)
  }
  // Q6: what the user said about where information lives
  if (informationSources.systems.length >= 2 || informationSources.fragmentation) {
    const named = informationSources.systems.length >= 2 ? ` (${informationSources.systems.join(', ')})` : ''
    const evidence = informationSources.fragmentation ? `: "${informationSources.fragmentation}"` : ''
    risks.push(
      `Your answer about information suggests it is spread across separate places${named}${evidence}. Steps that combine them need an integration or manual copying.`,
    )
  }
  if (informationSources.status === 'unclear') {
    risks.push(`Information sources are unclear (${informationSources.unclearReason}), so data access and integration needs can't be judged yet.`)
  }
  const sourceGapSteps = findings.filter((f) => f.informationFlags.some((g) => g.kind === 'not-in-sources'))
  if (sourceGapSteps.length) {
    risks.push(
      `Some inputs aren't in the information sources you listed (${sourceGapSteps.map((f) => `step ${f.stepNumber}`).join(', ')}); they may be missing, informal, or stored somewhere not yet mentioned.`,
    )
  }
  if (counts['ai-assist']) {
    risks.push('AI-assisted steps need a review loop and real examples to check accuracy; AI output can be confidently wrong.')
  }
  const outgoing = findings.filter((f) => f.signals.consequential.length && f.recommendation !== 'investigate')
  if (outgoing.length) {
    risks.push(
      `Steps that send or change things outside the business (${outgoing.map((f) => `step ${f.stepNumber}`).join(', ')}) should keep a human approval before they execute.`,
    )
  }
  if (counts.investigate) {
    risks.push(`${counts.investigate} step${counts.investigate === 1 ? ' is' : 's are'} not well enough understood to change safely yet.`)
  }

  // Questions to answer before implementation
  const openQuestions: string[] = missingAnswers.map((m) => `Questionnaire: ${m.label}`)
  if (processRisk === 'depends' && !text('risk')) openQuestions.push('In which situations are mistakes in this process serious?')
  if (context.judgment && !findings.some((f) => f.signals.judgmentAnswerMatches.length)) {
    openQuestions.push(
      `You described judgment calls ("${excerpt(context.judgment, 100)}"), but no step on the map clearly matches. Where in the process do those decisions happen?`,
    )
  }
  for (const f of findings) {
    if (f.recommendation === 'investigate') {
      openQuestions.push(`Step ${f.stepNumber} (${f.name}): what happens here, who does it, and what does it need and produce?`)
    } else {
      for (const m of f.missingInfo.filter((m) => !m.startsWith('How serious') && !m.startsWith('When mistakes'))) {
        openQuestions.push(`Step ${f.stepNumber} (${f.name}): ${m}`)
      }
    }
  }
  for (const f of findings) {
    for (const flag of f.informationFlags.filter((g) => g.kind === 'not-in-sources')) {
      openQuestions.push(`Step ${f.stepNumber} (${f.name}): where does "${flag.detail}" come from? It isn't in the information sources you listed.`)
    }
  }
  if (informationSources.status === 'unclear') {
    openQuestions.push('Which specific systems, documents, or people does this process get its information from?')
  }
  if (informationSources.fragmentation && informationSources.systems.length < 2) {
    openQuestions.push('Your information answer says it is spread out. Which systems or places is it spread across?')
  }
  // Systems to confirm access for: those already responsible for steps, plus those named in Q6 that steps rely on
  const namedAndUsed = findings.flatMap((f) => f.informationFlags.filter((g) => g.kind === 'integration').map((g) => g.detail))
  const known = automatedSystemSteps.length ? systems : []
  const extra = namedAndUsed.filter((n) => !known.some((k) => k.toLowerCase().includes(n.toLowerCase())))
  const accessToConfirm = [...new Set([...known, ...extra])]
  if (accessToConfirm.length) {
    openQuestions.push(
      `Can ${joinList(accessToConfirm)} be accessed programmatically, and who owns ${accessToConfirm.length === 1 ? 'it' : 'them'}?`,
    )
  }

  // Ordered next actions: missing answers first if they block ranking, then opportunities, then gaps
  const nextActions: NextAction[] = []
  if (missingAnswers.length) {
    nextActions.push({
      kind: 'questionnaire',
      title: 'Finish the questionnaire',
      detail: `${missingAnswers.length} of ${QUESTIONS.length} answers are missing, which lowers confidence and makes priorities less reliable.`,
    })
  }
  for (const o of opportunities) {
    const f = findings[o.stepNumber - 1]
    nextActions.push({ kind: 'opportunity', stepId: o.stepId, title: `Step ${o.stepNumber}: ${o.name}`, detail: f.nextAction })
  }
  for (const f of findings.filter((f) => f.recommendation === 'investigate')) {
    nextActions.push({ kind: 'investigate', stepId: f.stepId, title: `Clarify step ${f.stepNumber}: ${f.name}`, detail: f.nextAction })
  }
  for (const f of approvals) {
    nextActions.push({ kind: 'human', stepId: f.stepId, title: `Document decision criteria for step ${f.stepNumber}: ${f.name}`, detail: f.nextAction })
  }

  // First improvement: best-ranked opportunity with some impact evidence that we're reasonably
  // confident in. Without that, recommending a change would be a guess, so close the biggest gap first.
  const best = opportunities.find((o) => o.confidence !== 'low' && o.impact !== 'unknown')
  const firstImprovement: NextAction | null = best
    ? nextActions.find((a) => a.stepId === best.stepId && a.kind === 'opportunity')!
    : (nextActions.find((a) => a.kind === 'questionnaire') ?? nextActions.find((a) => a.kind === 'investigate') ?? nextActions[0] ?? null)

  const status = missingAnswers.length || counts.investigate ? 'partial' : 'complete'

  return {
    ...base,
    status,
    stepCount: steps.length,
    counts,
    findings,
    bottlenecks,
    opportunities,
    risks,
    firstImprovement,
    nextActions,
    openQuestions,
  }
}
