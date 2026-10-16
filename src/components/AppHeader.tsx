import { Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { FLOW_STEPS, flowIndexFor } from '../navigation'
import { useProject } from '../project/ProjectContext'
import { BrandMark } from './BrandMark'
import styles from './AppHeader.module.css'

interface AppHeaderProps {
  navOpen: boolean
  onOpenNav: () => void
}

export function AppHeader({ navOpen, onOpenNav }: AppHeaderProps) {
  const { project } = useProject()
  const { pathname } = useLocation()
  const index = flowIndexFor(pathname)

  return (
    <header className={styles.header}>
      <button
        type="button"
        className={styles.menu}
        onClick={onOpenNav}
        aria-label="Open navigation"
        aria-expanded={navOpen}
        aria-controls="app-sidebar"
      >
        <Menu size={22} />
      </button>

      <div className={styles.brand}>
        <BrandMark />
        <div>
          <p className={styles.title}>AI Product Evaluator</p>
          <p className={styles.tagline}>
            Map <span aria-hidden="true">&gt;</span> Evaluate <span aria-hidden="true">&gt;</span> Improve
          </p>
        </div>
      </div>

      <dl className={styles.project}>
        <div>
          <dt>Project:</dt>
          <dd className={styles.projectName}>{project.name || 'Untitled assessment'}</dd>
        </div>
        <div>
          <dt>Status:</dt>
          <dd>
            {index === -1 ? (
              <span className={styles.statusValue}>Overview</span>
            ) : (
              <>
                <span className={styles.statusValue}>{FLOW_STEPS[index].stepLabel}</span> • Step {index + 1} of{' '}
                {FLOW_STEPS.length}
              </>
            )}
          </dd>
        </div>
      </dl>

      <p className={styles.motto}>
        Smarter
        <br />
        Processes.
        <br />
        Better Results.
      </p>
    </header>
  )
}
