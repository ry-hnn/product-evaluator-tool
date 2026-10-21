import type { Answer } from '../conversation/conversationState'
import type { QuestionId } from '../conversation/questions'
import type { ProcessStep } from '../processMap/processMapState'

export type Recommendation = 'automate' | 'ai-assist' | 'keep-human' | 'investigate'

export type Confidence = 'high' | 'medium' | 'low'

/** Process-level risk from questionnaire Q5. `unknown` means it wasn't answered. */
export type RiskLevel = 'low' | 'moderate' | 'high' | 'depends' | 'unknown'

export interface EvaluationInput {
  businessGoal: string
  /** Submitted questionnaire answers only. Unanswered questions are absent. */
  answers: Partial<Record<QuestionId, Answer>>
  steps: ProcessStep[]
}

/** Words found in the step or answers that triggered a rule, kept for explanations. */
export interface StepSignals {
  routine: string[]
  interpretive: string[]
  /** Decisions or authorizations made in this step. */
  judgment: string[]
  /** Sensitive subjects (refunds, contracts, clinical…) that need a person's approval before execution. */
  sensitive: string[]
  /** Actions with outside consequences: sending, refunding, deleting, paying… */
  consequential: string[]
  /** Changes to records of truth: update, record, log… */
  recordChange: string[]
  frictionMatches: string[]
  judgmentAnswerMatches: string[]
  actor: 'system' | 'human' | 'unknown'
}

export interface InformationFlag {
  /**
   * not-in-sources: an input isn't in the sources the user listed (Q6) or produced earlier
   * unclear-sources: Q6 is too vague to check this step's inputs
   * integration: the step relies on a system the user named; access is unconfirmed
   * fragmented: the step needs information from two or more named systems
   */
  kind: 'not-in-sources' | 'unclear-sources' | 'integration' | 'fragmented'
  message: string
  /** The input or system the flag is about. */
  detail: string
}

/** What the user told us about where information lives (Q6). */
export interface InformationSources {
  status: 'unanswered' | 'unclear' | 'clear'
  text: string
  /** Systems named in the answer, exactly as written. Never inferred. */
  systems: string[]
  /** Phrase in the answer that says information is spread out, if any. */
  fragmentation: string | null
  unclearReason: string | null
}

/** How a step relates to one outcome the user selected (Q7). */
export interface OutcomeFit {
  outcome: string
  supported: boolean
  reason: string
}

export interface StepFinding {
  stepId: string
  stepNumber: number
  name: string
  description: string
  recommendation: Recommendation
  /** Evidence-based bullet points, in plain language. */
  reasoning: string[]
  benefit: string
  risk: string
  oversight: string | null
  missingInfo: string[]
  confidence: Confidence
  confidenceExplanation: string
  nextAction: string
  signals: StepSignals
  informationFlags: InformationFlag[]
  /** One entry per selected outcome; empty for Keep Human / Investigate or when none were selected. */
  outcomeFit: OutcomeFit[]
}

/** `low` = outcomes were selected but the step doesn't clearly support any of them. */
export type Impact = 'high' | 'medium' | 'low' | 'unknown'
export type Feasibility = 'high' | 'medium' | 'low'

/** An Automate or AI Assist step, ranked by the ordered criteria in `prioritize`. */
export interface Opportunity {
  stepId: string
  stepNumber: number
  name: string
  recommendation: Extract<Recommendation, 'automate' | 'ai-assist'>
  impact: Impact
  feasibility: Feasibility
  risk: RiskLevel
  confidence: Confidence
  /** Why it sits where it does in the ranking. */
  rationale: string[]
}

export interface NextAction {
  title: string
  detail: string
  stepId?: string
  kind: 'opportunity' | 'investigate' | 'human' | 'questionnaire'
}

export interface MissingAnswer {
  id: QuestionId
  label: string
}

export interface ProcessAssessment {
  /** `empty` when there are no steps to evaluate. */
  status: 'empty' | 'partial' | 'complete'
  goal: { text: string; source: 'questionnaire' | 'setup' } | null
  processDescription: string | null
  processRisk: RiskLevel
  informationSources: InformationSources
  /** Outcomes chosen in Q7, empty if not answered. */
  selectedOutcomes: string[]
  stepCount: number
  counts: Record<Recommendation, number>
  findings: StepFinding[]
  bottlenecks: string[]
  opportunities: Opportunity[]
  risks: string[]
  firstImprovement: NextAction | null
  nextActions: NextAction[]
  openQuestions: string[]
  missingAnswers: MissingAnswer[]
}
