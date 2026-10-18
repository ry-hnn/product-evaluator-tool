import { ArrowLeft, ArrowRight, FileDown } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useConversation } from '../conversation/ConversationContext'
import { FLOW_STEPS, HOME, flowIndexFor } from '../navigation'
import { Button } from './Button'
import styles from './FlowFooter.module.css'

/** Bottom bar: back, flow stepper, continue. Shown on flow pages only. */
export function FlowFooter() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { state: conversation } = useConversation()
  const index = flowIndexFor(pathname)
  if (index === -1) return null

  const prev = index === 0 ? { path: HOME.path, label: HOME.label } : { path: FLOW_STEPS[index - 1].path, label: FLOW_STEPS[index - 1].navLabel }
  const next = FLOW_STEPS[index + 1]
  // The questionnaire has to be finished before moving on
  const blocked = FLOW_STEPS[index].path === '/questionnaire' && conversation.status !== 'complete'

  return (
    <footer className={styles.footer}>
      <Button variant="secondary" size="lg" iconLeft={<ArrowLeft size={18} />} onClick={() => navigate(prev.path)}>
        <span className={styles.long}>Back to {prev.label}</span>
        <span className={styles.short}>Back</span>
      </Button>

      <ol className={styles.stepper} aria-label="Assessment progress">
        {FLOW_STEPS.map((step, i) => {
          const state = i < index ? 'done' : i === index ? 'current' : 'upcoming'
          return (
            <li key={step.path} className={`${styles.step} ${styles[state]}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className={styles.marker} aria-hidden="true">
                {state === 'current' ? i + 1 : null}
              </span>
              <span className={styles.number}>{i + 1}</span>
              <span className={styles.label}>{step.stepLabel}</span>
            </li>
          )
        })}
      </ol>

      {next ? (
        <Button
          size="lg"
          iconRight={<ArrowRight size={18} />}
          onClick={() => navigate(next.path)}
          disabled={blocked}
          title={blocked ? 'Answer all questions to continue' : undefined}
        >
          <span className={styles.long}>Continue to {next.navLabel}</span>
          <span className={styles.short}>Continue</span>
        </Button>
      ) : (
        // Last step: the report is what comes next
        <Button size="lg" iconLeft={<FileDown size={18} />} onClick={() => navigate('/report')}>
          <span className={styles.long}>Export report</span>
          <span className={styles.short}>Report</span>
        </Button>
      )}
    </footer>
  )
}
