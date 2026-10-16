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
  judgment: string[]
  /** Actions with outside consequences: sending, refunding, deleting, paying… */
  consequential: string[]
  /** Changes to records of truth: update, record, log… */
  recordChange: string[]
  frictionMatches: string[]
  judgmentAnswerMatches: string[]
  actor: 'system' | 'human' | 'unknown'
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
}

export type Impact = 'high' | 'medium' | 'unknown'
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
