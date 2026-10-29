import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Printer } from 'lucide-react'
import { APP_NAME } from '../brand'
import { BrandMark } from '../components/BrandMark'
import { Button } from '../components/Button'
import { useConversation } from '../conversation/ConversationContext'
import { formatAnswer } from '../conversation/conversationState'
import { QUESTIONS } from '../conversation/questions'
import { CATEGORY, CONFIDENCE_LABEL } from '../evaluation/categories'
import { RECOMMENDATION_ORDER } from '../evaluation/evaluateProcess'
import type { ProcessAssessment, StepFinding } from '../evaluation/types'
import { useAssessmentResult } from '../evaluation/useAssessmentResult'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { useProject } from '../project/ProjectContext'
import { formatReportDate, reportFileTitle, reportReadiness } from './reportModel'
import styles from './ReportPage.module.css'

const RISK_LABEL = {
  low: 'Low',
  moderate: 'Moderate',
  high: 'High',
  depends: 'Depends on the situation',
  unknown: 'Not answered',
} as const

/** Client-facing assessment report. Printed or saved as PDF from the browser. */
export function ReportPage() {
  const navigate = useNavigate()
  const { project } = useProject()
  const { state: conversation } = useConversation()
  const { state: map } = useProcessMap()
  const assessment = useAssessmentResult()
  const [date] = useState(() => new Date())
  const readiness = reportReadiness(assessment)
  const title = project.name.trim() || 'Untitled assessment'

  // Browsers suggest the page title as the PDF file name
  useEffect(() => {
    const previous = document.title
    document.title = reportFileTitle(project.name, date, readiness.complete)
    return () => {
      document.title = previous
    }
  }, [project.name, date, readiness.complete])

  return (
    <div className={styles.screen}>
      <div className={styles.toolbar}>
        <Button variant="secondary" iconLeft={<ArrowLeft size={16} />} onClick={() => navigate('/evaluation')}>
          Back to Evaluation
        </Button>
        <p className={styles.toolbarNote}>
          {readiness.complete ? 'Ready to share.' : 'Draft: see the notes on the cover.'} Use Print, then choose "Save as PDF".
        </p>
        <Button iconLeft={<Printer size={16} />} onClick={() => window.print()}>
          Print / Save as PDF
        </Button>
      </div>

      <article className={styles.paper} aria-label="Assessment report">
        <header className={styles.cover}>
          <div className={styles.brand}>
            <BrandMark size={32} />
            <span>{APP_NAME}</span>
          </div>
          <p className={styles.eyebrow}>Process Assessment</p>
          <h1 className={styles.title}>{title}</h1>
          <dl className={styles.meta}>
            <div>
              <dt>Process type</dt>
              <dd>{project.processType}</dd>
            </div>
            <div>
              <dt>Date</dt>
              <dd>{formatReportDate(date)}</dd>
            </div>
            <div>
              <dt>Steps assessed</dt>
              <dd>{assessment.stepCount}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{readiness.complete ? 'Complete' : 'Draft'}</dd>
            </div>
          </dl>
          {!readiness.complete && (
            <div className={styles.draft}>
              <strong>Draft.</strong> This report is not final:
              <ul>
                {readiness.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          )}
        </header>

        <Summary assessment={assessment} />

        <section className={styles.section}>
          <h2 className={styles.h2}>2. Recommended actions</h2>
          <p className={styles.note}>
            In priority order: impact (the friction and outcomes you described), then strength of evidence, feasibility, and
            risk.
          </p>
          {assessment.nextActions.length ? (
            <ol className={styles.actions}>
              {assessment.nextActions.map((action, i) => {
                const opportunity = assessment.opportunities.find(
                  (o) => o.stepId === action.stepId && action.kind === 'opportunity',
                )
                return (
                  <li key={`${action.kind}-${action.stepId ?? i}`} className={styles.keep}>
                    <p className={styles.actionTitle}>
                      {i + 1}. {action.title}
                      {opportunity && (
                        <span className={`${styles.tag} ${styles[CATEGORY[opportunity.recommendation].tone]}`}>
                          {CATEGORY[opportunity.recommendation].label}
                        </span>
                      )}
                    </p>
                    <p>{action.detail}</p>
                    {opportunity && (
                      <ul className={styles.rationale}>
                        {opportunity.rationale.map((r) => (
                          <li key={r}>{r}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                )
              })}
            </ol>
          ) : (
            <p className={styles.muted}>No actions yet. Add process steps to generate recommendations.</p>
          )}
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>3. Findings at a glance</h2>
          <List title="Bottlenecks and friction" items={assessment.bottlenecks} empty="No friction was described." />
          <List title="Risks and dependencies" items={assessment.risks} empty="No specific risks were identified." />
          <List title="Questions to answer before making changes" items={assessment.openQuestions} empty="None." />
        </section>

        <section className={styles.section}>
          <h2 className={styles.h2}>4. Process map</h2>
          {map.steps.length ? (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">#</th>
                  <th scope="col">Step</th>
                  <th scope="col">Responsible</th>
                  <th scope="col">Inputs</th>
                  <th scope="col">Outputs</th>
                  <th scope="col">Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {map.steps.map((step, i) => {
                  const finding = assessment.findings[i]
                  return (
                    <tr key={step.id}>
                      <td>{i + 1}</td>
                      <td>
                        <strong>{step.name || 'Untitled step'}</strong>
                        {step.description && <span className={styles.cellNote}>{step.description}</span>}
                      </td>
                      <td>{step.responsible || '—'}</td>
                      <td className={styles.preLine}>{step.inputs || '—'}</td>
                      <td className={styles.preLine}>{step.outputs || '—'}</td>
                      <td>
                        <span className={`${styles.tag} ${styles[CATEGORY[finding.recommendation].tone]}`}>
                          {CATEGORY[finding.recommendation].label}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <p className={styles.muted}>No steps on the map yet.</p>
          )}
        </section>

        {assessment.findings.length > 0 && (
          <section className={`${styles.section} ${styles.newPage}`}>
            <h2 className={styles.h2}>5. Step-by-step findings</h2>
            {assessment.findings.map((f) => (
              <Finding key={f.stepId} finding={f} />
            ))}
          </section>
        )}

        <section className={styles.section}>
          <h2 className={styles.h2}>{assessment.findings.length ? '6' : '5'}. How this assessment was made</h2>
          <ul className={styles.bullets}>
            <li>
              Each step on the process map was classified with transparent rules based on its wording: decisions and
              authorizations stay with people; reading, sorting, and drafting can be AI-assisted with review; routine
              handling can be automated with safeguards. Steps without enough detail are marked Investigate rather than
              guessed.
            </li>
            <li>
              Your questionnaire answers were matched to steps to judge where the friction is, where judgment is needed,
              how serious mistakes are, whether the needed information is available, and which outcomes each step supports.
            </li>
            <li>
              Anything that sends or changes something outside the business keeps a human approval before it happens.
            </li>
            <li>
              Confidence reflects how complete the evidence is. Priorities are ordered categories, not scores.
            </li>
          </ul>
          <p className={styles.limits}>
            <strong>Limitations.</strong> This is a structured, qualitative assessment, not a measurement. It contains no
            estimates of time or cost savings, and it can misread unusual wording. Treat it as a starting point for
            decisions, and confirm system access, data quality, and risk before changing a process.
          </p>
        </section>

        <section className={`${styles.section} ${styles.newPage}`}>
          <h2 className={styles.h2}>Appendix: Questionnaire answers</h2>
          <dl className={styles.answers}>
            {QUESTIONS.map((q) => (
              <div key={q.id} className={styles.keep}>
                <dt>{q.prompt}</dt>
                <dd className={styles.preLine}>
                  {conversation.completed.includes(q.id) ? (
                    formatAnswer(q, conversation.answers[q.id]) || '—'
                  ) : (
                    <span className={styles.muted}>Not answered</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <footer className={styles.footer}>
          Prepared with {APP_NAME} on {formatReportDate(date)}.
        </footer>
      </article>
    </div>
  )
}

function Summary({ assessment }: { assessment: ProcessAssessment }) {
  const { goal, counts, firstImprovement, informationSources: sources } = assessment
  return (
    <section className={styles.section}>
      <h2 className={styles.h2}>1. Summary</h2>
      <dl className={styles.summary}>
        <div className={styles.wide}>
          <dt>Business goal</dt>
          <dd>{goal?.text ?? 'Not provided.'}</dd>
        </div>
        <div className={styles.wide}>
          <dt>Process as described</dt>
          <dd>{assessment.processDescription ?? 'Not described.'}</dd>
        </div>
        <div>
          <dt>Consequence of mistakes</dt>
          <dd>{RISK_LABEL[assessment.processRisk]}</dd>
        </div>
        <div>
          <dt>Systems named</dt>
          <dd>
            {sources.systems.length
              ? sources.systems.join(', ')
              : sources.status === 'unanswered'
                ? 'Not answered'
                : 'None named specifically'}
          </dd>
        </div>
        <div className={styles.wide}>
          <dt>Outcomes that matter</dt>
          <dd>{assessment.selectedOutcomes.length ? assessment.selectedOutcomes.join(', ') : 'Not selected'}</dd>
        </div>
      </dl>

      <p className={styles.countsTitle}>Steps by recommendation</p>
      <ul className={styles.counts} aria-label="Number of steps in each recommendation category">
        {RECOMMENDATION_ORDER.map((r) => (
          <li key={r} className={styles[CATEGORY[r].tone]}>
            <span className={styles.count}>
              {counts[r]}
              <span className={styles.countUnit}> {counts[r] === 1 ? 'step' : 'steps'}</span>
            </span>
            <span className={styles.countLabel}>{CATEGORY[r].label}</span>
            <span className={styles.countNote}>{CATEGORY[r].definition}</span>
          </li>
        ))}
      </ul>

      {firstImprovement && (
        <div className={`${styles.first} ${styles.keep}`}>
          <p className={styles.firstLabel}>Recommended first improvement</p>
          <p className={styles.firstTitle}>{firstImprovement.title}</p>
          <p>{firstImprovement.detail}</p>
        </div>
      )}
    </section>
  )
}

function List({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className={styles.listBlock}>
      <h3 className={styles.h3}>{title}</h3>
      {items.length ? (
        <ul className={styles.bullets}>
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className={styles.muted}>{empty}</p>
      )}
    </div>
  )
}

function Finding({ finding: f }: { finding: StepFinding }) {
  const category = CATEGORY[f.recommendation]
  const assessed = f.recommendation === 'automate' || f.recommendation === 'ai-assist'
  return (
    <div className={`${styles.finding} ${styles[category.tone]} ${styles.keep}`}>
      <h3 className={styles.findingTitle}>
        {f.stepNumber}. {f.name}
        <span className={`${styles.tag} ${styles[category.tone]}`}>{category.label}</span>
        <span className={styles.confidence}>{CONFIDENCE_LABEL[f.confidence]}</span>
      </h3>
      {f.description && <p className={styles.muted}>{f.description}</p>}
      <dl className={styles.findingFields}>
        <dt>Why</dt>
        <dd>
          <ul className={styles.bullets}>
            {f.reasoning.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </dd>
        <dt>Potential benefit</dt>
        <dd>{f.benefit}</dd>
        <dt>Risk or limitation</dt>
        <dd>{f.risk}</dd>
        {f.oversight && (
          <>
            <dt>Human oversight</dt>
            <dd>{f.oversight}</dd>
          </>
        )}
        {assessed && f.outcomeFit.length > 0 && (
          <>
            <dt>Outcomes</dt>
            <dd>
              <ul className={styles.bullets}>
                {f.outcomeFit.map((o) => (
                  <li key={o.outcome}>
                    {o.supported ? 'Supports' : "Doesn't clearly support"} {o.outcome}: {o.reason}
                  </li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {f.informationFlags.length > 0 && (
          <>
            <dt>Information and systems</dt>
            <dd>
              <ul className={styles.bullets}>
                {f.informationFlags.map((flag) => (
                  <li key={flag.kind + flag.detail}>{flag.message}</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {f.missingInfo.length > 0 && (
          <>
            <dt>Missing information</dt>
            <dd>
              <ul className={styles.bullets}>
                {f.missingInfo.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        <dt>Confidence</dt>
        <dd>{f.confidenceExplanation}</dd>
        <dt>Next action</dt>
        <dd>
          <strong>{f.nextAction}</strong>
        </dd>
      </dl>
    </div>
  )
}
