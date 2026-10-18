import { FilePlus2, Lightbulb, Mail, X } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useConversation } from '../conversation/ConversationContext'
import { FLOW_STEPS, HOME } from '../navigation'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { useAssessment } from '../persistence/AssessmentContext'
import { useProject } from '../project/ProjectContext'
import { ConfirmDialog } from './ConfirmDialog'
import { NavItem } from './NavItem'
import styles from './Sidebar.module.css'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <aside id="app-sidebar" className={`${styles.sidebar} ${open ? styles.open : ''}`} aria-label="Primary">
      <div className={styles.headingRow}>
        <p className={styles.heading}>Navigation</p>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      <nav className={styles.nav}>
        <NavItem to={HOME.path} label={HOME.label} icon={HOME.icon} />
        {FLOW_STEPS.map((step, i) => (
          <NavItem key={step.path} to={step.path} label={step.navLabel} icon={step.icon} number={i + 1} />
        ))}
      </nav>

      <NewAssessmentButton />

      <hr className={styles.rule} />

      <QuickInfo />

      <div className={styles.help}>
        <Lightbulb size={22} className={styles.helpIcon} aria-hidden="true" />
        <div>
          <p className={styles.helpTitle}>Need Help?</p>
          <p className={styles.helpText}>You can edit any step in the map or go back to refine your answers.</p>
        </div>
      </div>
    </aside>
  )
}

function NewAssessmentButton() {
  const { startNewAssessment } = useAssessment()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  return (
    <>
      <button type="button" className={styles.newButton} onClick={() => setConfirming(true)}>
        <FilePlus2 size={18} aria-hidden="true" />
        Start new assessment
      </button>
      <ConfirmDialog
        open={confirming}
        title="Start new assessment?"
        message="This clears the current project details, questionnaire answers, and process map. It can't be undone."
        confirmLabel="Clear and start new"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          startNewAssessment()
          setConfirming(false)
          navigate('/new-assessment')
        }}
      />
    </>
  )
}

function QuickInfo() {
  const { project, updatedAt: projectUpdated } = useProject()
  const { updatedAt: conversationUpdated } = useConversation()
  const { state: map, updatedAt: mapUpdated } = useProcessMap()
  const [loadedAt] = useState(() => Date.now())

  // Most recent change across all stores (restored saves carry their save time); otherwise when the app opened
  const changes = [projectUpdated, conversationUpdated, mapUpdated].filter((t): t is number => t !== null)
  const lastUpdated = new Date(changes.length ? Math.max(...changes) : loadedAt)

  return (
    <section className={styles.quickInfo} aria-labelledby="quick-info-heading">
      <p id="quick-info-heading" className={styles.heading}>
        Quick Info
      </p>
      <dl className={styles.infoCard}>
        <div>
          <dt>Business Goal</dt>
          <dd>{project.businessGoal || 'Not set yet'}</dd>
        </div>
        <div>
          <dt>Process Type</dt>
          <dd className={styles.withIcon}>
            {project.processType}
            <Mail size={22} strokeWidth={1.75} aria-hidden="true" className={styles.infoIcon} />
          </dd>
        </div>
        <div>
          <dt>Steps Identified</dt>
          <dd className={styles.bigNumber}>{map.steps.length}</dd>
        </div>
        <div className={styles.updated}>
          <dt>Last Updated</dt>
          <dd>
            {dateFormat.format(lastUpdated)}&nbsp;&nbsp;{timeFormat.format(lastUpdated)}
          </dd>
        </div>
      </dl>
    </section>
  )
}
