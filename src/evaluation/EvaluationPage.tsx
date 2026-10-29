import { useNavigate } from 'react-router-dom'
import { AlertTriangle, BarChart3, FileDown, Flag, MessagesSquare, Network } from 'lucide-react'
import { Button } from '../components/Button'
import { EmptyState } from '../components/EmptyState'
import { Panel } from '../components/Panel'
import { useConversation } from '../conversation/ConversationContext'
import type { QuestionId } from '../conversation/questions'
import { useAssessment } from '../persistence/AssessmentContext'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { isSampleMap } from '../processMap/processMapState'
import { CATEGORY, CONFIDENCE_LABEL } from './categories'
import { RECOMMENDATION_ORDER } from './evaluateProcess'
import type { NextAction, Opportunity, ProcessAssessment, StepFinding } from './types'
import { useAssessmentResult } from './useAssessmentResult'
import styles from './EvaluationPage.module.css'

const RISK_LABEL = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  depends: 'Depends on the situation',
  unknown: 'Not answered',
} as const

function sourcesLabel({ informationSources: s }: ProcessAssessment): string {
  if (s.status === 'unanswered') return 'Not answered'
  if (s.systems.length) return s.systems.join(', ')
  return s.status === 'unclear' ? 'Unclear from your answer' : 'None named specifically'
}

const FLAG_LABEL = {
  'not-in-sources': 'Source not listed',
  'unclear-sources': 'Source unclear',
  integration: 'Access to confirm',
  fragmented: 'Several systems',
} as const

export function EvaluationPage() {
  const navigate = useNavigate()
  const { state: conversation, dispatch: conversationDispatch } = useConversation()
  const { state: map, dispatch: mapDispatch } = useProcessMap()
  const { loadDemo } = useAssessment()
  // Offer the demo only when it can't overwrite real work
  const canLoadDemo = conversation.completed.length === 0 && (map.steps.length === 0 || isSampleMap(map.steps))

  // Recomputed from current answers and map, so every edit is reflected immediately
  const assessment = useAssessmentResult()

  const editQuestion = (id: QuestionId) => {
    conversationDispatch({ type: 'edit', id })
    navigate('/questionnaire')
  }
  const editStep = (stepId: string) => {
    mapDispatch({ type: 'select', id: stepId })
    navigate('/process-map')
  }

  return (
    <div className={styles.page}>
      <Panel
        icon={<BarChart3 size={32} />}
        title="Evaluation"
        subtitle="Where automation, AI assistance, and human judgment fit in this process"
        actions={
          <div className={styles.headerActions}>
            <Button variant="secondary" iconLeft={<MessagesSquare size={16} />} onClick={() => navigate('/questionnaire')}>
              Edit answers
            </Button>
            <Button variant="secondary" iconLeft={<Network size={16} />} onClick={() => navigate('/process-map')}>
              Edit process map
            </Button>
            <Button iconLeft={<FileDown size={16} />} onClick={() => navigate('/report')} disabled={assessment.status === 'empty'}>
              Export report
            </Button>
          </div>
        }
      >
        {assessment.missingAnswers.length > 0 && (
          <MissingAnswersNotice
            assessment={assessment}
            canLoadSample={canLoadDemo}
            onEdit={editQuestion}
            onLoadSample={loadDemo}
          />
        )}

        {assessment.status === 'empty' ? (
          <EmptyState
            icon={<Network size={22} strokeWidth={1.75} />}
            title="No process steps to evaluate"
            description="Add the steps of your process on the Process Map, then come back here for the assessment."
          >
            <Button onClick={() => navigate('/process-map')}>Go to Process Map</Button>
          </EmptyState>
        ) : (
          <Assessment assessment={assessment} onEditStep={editStep} />
        )}

        <Methodology />
      </Panel>
    </div>
  )
}

function MissingAnswersNotice({
  assessment,
  canLoadSample,
  onEdit,
  onLoadSample,
}: {
  assessment: ProcessAssessment
  canLoadSample: boolean
  onEdit: (id: QuestionId) => void
  onLoadSample: () => void
}) {
  const missing = assessment.missingAnswers
  return (
    <section className={styles.notice} aria-labelledby="missing-heading">
      <AlertTriangle size={22} className={styles.noticeIcon} aria-hidden="true" />
      <div className={styles.noticeBody}>
        <h2 id="missing-heading" className={styles.noticeTitle}>
          Questionnaire incomplete: {missing.length} of 7 answers missing
        </h2>
        <p className={styles.noticeText}>
          Where answers are missing, findings rely on the process map alone and confidence is lowered. Nothing has
          been assumed on your behalf.
        </p>
        <ul className={styles.missingList}>
          {missing.map((m) => (
            <li key={m.id}>
              <button type="button" className={styles.missingLink} onClick={() => onEdit(m.id)}>
                {m.label}
              </button>
            </li>
          ))}
        </ul>
        {canLoadSample && (
          <p className={styles.sampleRow}>
            Exploring the demo?{' '}
            <Button variant="link" className={styles.wrapLink} onClick={onLoadSample}>
              Load the customer email demo (sample answers and process map)
            </Button>
          </p>
        )}
      </div>
    </section>
  )
}

function Assessment({ assessment, onEditStep }: { assessment: ProcessAssessment; onEditStep: (id: string) => void }) {
  const { goal, counts } = assessment
  return (
    <>
      <section className={styles.section} aria-labelledby="overview-heading">
        <h2 id="overview-heading" className={styles.sectionTitle}>
          Overview
        </h2>
        <dl className={styles.overview}>
          <div className={styles.overviewWide}>
            <dt>
              Business goal{goal && <span className={styles.source}>{goal.source === 'questionnaire' ? 'from questionnaire' : 'from setup'}</span>}
            </dt>
            <dd>{goal?.text ?? 'Not provided yet.'}</dd>
          </div>
          <div className={styles.overviewWide}>
            <dt>Process as described</dt>
            <dd>{assessment.processDescription ?? 'Not described yet. The evaluation uses the process map only.'}</dd>
          </div>
          <div>
            <dt>Steps evaluated</dt>
            <dd className={styles.bigValue}>{assessment.stepCount}</dd>
          </div>
          <div>
            <dt>Consequence of mistakes</dt>
            <dd className={styles.value}>{RISK_LABEL[assessment.processRisk]}</dd>
          </div>
          <div>
            <dt>Systems you named</dt>
            <dd>{sourcesLabel(assessment)}</dd>
          </div>
          <div>
            <dt>Outcomes that matter</dt>
            <dd>{assessment.selectedOutcomes.length ? assessment.selectedOutcomes.join(', ') : 'Not selected yet'}</dd>
          </div>
        </dl>

        <h3 id="categories-heading" className={styles.categoriesTitle}>
          Steps by recommendation
        </h3>
        <p className={styles.sectionNote}>
          How many of the {assessment.stepCount} steps fall into each category. These are counts, not priorities; the
          order to act in is under Prioritized next actions.
        </p>
        <ul className={styles.categories} aria-labelledby="categories-heading">
          {RECOMMENDATION_ORDER.map((r) => (
            <li key={r} className={`${styles.category} ${styles[CATEGORY[r].tone]}`}>
              <span className={styles.categoryCount}>
                {counts[r]}
                <span className={styles.categoryUnit}> {counts[r] === 1 ? 'step' : 'steps'}</span>
              </span>
              <span className={styles.categoryLabel}>{CATEGORY[r].label}</span>
              <span className={styles.categoryDefinition}>{CATEGORY[r].definition}</span>
            </li>
          ))}
        </ul>
      </section>

      {assessment.firstImprovement && (
        <section className={styles.first} aria-labelledby="first-heading">
          <Flag size={22} className={styles.firstIcon} aria-hidden="true" />
          <div>
            <h2 id="first-heading" className={styles.firstLabel}>
              Recommended first improvement
            </h2>
            <p className={styles.firstTitle}>{assessment.firstImprovement.title}</p>
            <p className={styles.firstDetail}>{assessment.firstImprovement.detail}</p>
          </div>
        </section>
      )}

      <section className={styles.section} aria-labelledby="actions-heading">
        <h2 id="actions-heading" className={styles.sectionTitle}>
          Prioritized next actions
        </h2>
        <p className={styles.sectionNote}>
          Ordered by impact, strength of evidence, feasibility, then risk. See "How this evaluation works" below.
        </p>
        <ol className={styles.actions}>
          {assessment.nextActions.map((action, i) => (
            <ActionItem
              key={`${action.kind}-${action.stepId ?? i}`}
              action={action}
              rank={i + 1}
              opportunity={assessment.opportunities.find((o) => o.stepId === action.stepId && action.kind === 'opportunity')}
            />
          ))}
        </ol>
      </section>

      <div className={styles.columns}>
        <ListSection id="bottlenecks" title="Bottlenecks and friction" items={assessment.bottlenecks} empty="No friction described yet." />
        <ListSection id="risks" title="Risks and dependencies" items={assessment.risks} empty="No specific risks identified from the information provided." />
        <ListSection id="questions" title="Questions to answer first" items={assessment.openQuestions} empty="No open questions." />
      </div>

      <section className={styles.section} aria-labelledby="findings-heading">
        <h2 id="findings-heading" className={styles.sectionTitle}>
          Step-by-step findings
        </h2>
        <ol className={styles.findings}>
          {assessment.findings.map((f) => (
            <li key={f.stepId}>
              <FindingCard finding={f} onEdit={() => onEditStep(f.stepId)} />
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}

const ACTION_KIND = {
  questionnaire: 'Information',
  opportunity: 'Opportunity',
  investigate: 'Investigate',
  human: 'Keep human',
} as const

function ActionItem({ action, rank, opportunity }: { action: NextAction; rank: number; opportunity?: Opportunity }) {
  const tone = opportunity ? CATEGORY[opportunity.recommendation].tone : action.kind === 'human' ? 'amber' : action.kind === 'investigate' ? 'purple' : 'neutral'
  return (
    <li className={`${styles.action} ${styles[tone]}`}>
      <span className={styles.actionRank} aria-hidden="true">
        {rank}
      </span>
      <div className={styles.actionBody}>
        <p className={styles.actionTitle}>
          {action.title}
          <span className={styles.tag}>{opportunity ? CATEGORY[opportunity.recommendation].label : ACTION_KIND[action.kind]}</span>
        </p>
        <p className={styles.actionDetail}>{action.detail}</p>
        {opportunity && (
          <ul className={styles.rationale} aria-label="Why it is ranked here">
            {opportunity.rationale.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

function ListSection({ id, title, items, empty }: { id: string; title: string; items: string[]; empty: string }) {
  return (
    <section className={styles.listSection} aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className={styles.listTitle}>
        {title}
      </h2>
      {items.length ? (
        <ul className={styles.bullets}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>{empty}</p>
      )}
    </section>
  )
}

function FindingCard({ finding: f, onEdit }: { finding: StepFinding; onEdit: () => void }) {
  const category = CATEGORY[f.recommendation]
  return (
    <article className={`${styles.finding} ${styles[category.tone]}`} aria-labelledby={`finding-${f.stepId}`}>
      <header className={styles.findingHeader}>
        <span className={styles.findingNumber} aria-hidden="true">
          {f.stepNumber}
        </span>
        <h3 id={`finding-${f.stepId}`} className={styles.findingName}>
          <span className="visually-hidden">Step {f.stepNumber}: </span>
          {f.name}
        </h3>
        <span className={styles.badge}>{category.label}</span>
        <span className={`${styles.confidence} ${styles[f.confidence]}`}>{CONFIDENCE_LABEL[f.confidence]}</span>
      </header>
      {f.description && <p className={styles.findingDescription}>{f.description}</p>}

      <h4 className={styles.fieldLabel}>Why</h4>
      <ul className={styles.bullets}>
        {f.reasoning.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>

      <dl className={styles.fields}>
        <div>
          <dt className={styles.fieldLabel}>Potential benefit</dt>
          <dd>{f.benefit}</dd>
        </div>
        <div>
          <dt className={styles.fieldLabel}>Risk or limitation</dt>
          <dd>{f.risk}</dd>
        </div>
        <div>
          <dt className={styles.fieldLabel}>Human oversight</dt>
          <dd>{f.oversight ?? 'Decide once the step is clarified.'}</dd>
        </div>
        <div>
          <dt className={styles.fieldLabel}>Missing information</dt>
          <dd>
            {f.missingInfo.length ? (
              <ul className={styles.compactList}>
                {f.missingInfo.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            ) : (
              'None identified.'
            )}
          </dd>
        </div>
        {(f.recommendation === 'automate' || f.recommendation === 'ai-assist') && (
          <div>
            <dt className={styles.fieldLabel}>Your outcomes</dt>
            <dd>
              {f.outcomeFit.length ? (
                <ul className={styles.compactList}>
                  {f.outcomeFit.map((o) => (
                    <li key={o.outcome} className={o.supported ? undefined : styles.unsupported}>
                      <span className="visually-hidden">{o.supported ? 'Supports' : 'Does not clearly support'}: </span>
                      <span aria-hidden="true">{o.supported ? '✓ ' : '– '}</span>
                      <strong>{o.outcome}</strong>: {o.reason}
                    </li>
                  ))}
                </ul>
              ) : (
                'No outcomes selected in the questionnaire, so fit is unknown.'
              )}
            </dd>
          </div>
        )}
        {f.informationFlags.length > 0 && (
          <div>
            <dt className={styles.fieldLabel}>Information and systems</dt>
            <dd>
              <ul className={styles.compactList}>
                {f.informationFlags.map((flag) => (
                  <li key={flag.kind + flag.detail}>
                    <strong>{FLAG_LABEL[flag.kind]}:</strong> {flag.message}
                  </li>
                ))}
              </ul>
            </dd>
          </div>
        )}
        <div className={styles.fieldWide}>
          <dt className={styles.fieldLabel}>Confidence</dt>
          <dd>{f.confidenceExplanation}</dd>
        </div>
      </dl>

      <div className={styles.next}>
        <p>
          <span className={styles.nextLabel}>Next action:</span> {f.nextAction}
        </p>
        <Button variant="link" onClick={onEdit} aria-label={`Edit step ${f.stepNumber} on the process map`}>
          Edit step
        </Button>
      </div>
    </article>
  )
}

function Methodology() {
  return (
    <details className={styles.method}>
      <summary>How this evaluation works</summary>
      <div className={styles.methodBody}>
        <p>
          This is a transparent, rule-based first pass, not a prediction. It runs entirely in your browser and does not
          use an AI model.
        </p>
        <ul className={styles.bullets}>
          <li>
            <strong>Classification.</strong> Each step is read for task words, mainly in its name: decisions and
            authorizations (approve, decide, refund) mean Keep Human; reading and writing (classify, review, draft) mean
            AI Assist; routine handling (record, look up, update) means Automate. Writing down details from a phone
            call is AI Assist, and a "review" inside routine work is treated as a person's check. A step with too little detail, or
            wording that fits none of these, is marked Investigate instead of guessed.
          </li>
          <li>
            <strong>Your answers.</strong> Questionnaire answers are matched to steps by shared specific words. If your
            judgment answer clearly points to a step, it stays human-led. Your friction answer raises a step's impact.
          </li>
          <li>
            <strong>Information and systems.</strong> Each step's inputs are checked against the information sources
            you listed and the outputs of earlier steps. Inputs that aren't covered are flagged, and steps that rely on a
            system you named are marked "access to confirm". Only systems you actually named are used; if your answer is
            too general, steps are flagged for confirmation instead.
          </li>
          <li>
            <strong>Outcomes.</strong> Each Automate or AI Assist step is checked against the outcomes you selected with
            simple rules (for example, AI-assisted work only reduces errors if every output is reviewed). Outcomes affect
            ranking and explanations, never whether a step is safe to change. With no outcomes selected, fit stays unknown.
          </li>
          <li>
            <strong>Safety.</strong> Steps that send or change things outside the business always keep a human approval
            before they execute, even when the preparation can be automated.
          </li>
          <li>
            <strong>Confidence</strong> counts the gaps in the evidence: none is high, one is medium, two or more is low.
            Gaps include missing step details, an unanswered risk question, or conflicting signals.
          </li>
          <li>
            <strong>Priority</strong> orders Automate and AI Assist steps by impact (friction you described, then
            outcomes you selected), then confidence, then feasibility, then risk. These are ordered categories, not scores. They do not estimate time or cost savings.
          </li>
        </ul>
        <p className={styles.muted}>
          Keyword matching can misread unusual wording. Treat these findings as a structured starting point for a
          conversation, and correct the process map or your answers where they don't match reality.
        </p>
      </div>
    </details>
  )
}
