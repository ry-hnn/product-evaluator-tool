import { Menu, Moon, Sun } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { APP_NAME } from '../brand'
import { FLOW_STEPS, flowIndexFor } from '../navigation'
import { useAssessment } from '../persistence/AssessmentContext'
import { useProject } from '../project/ProjectContext'
import { useTheme } from '../theme'
import { BrandMark } from './BrandMark'
import styles from './AppHeader.module.css'

interface AppHeaderProps {
  navOpen: boolean
  onOpenNav: () => void
}

const timeFormat = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })

export function AppHeader({ navOpen, onOpenNav }: AppHeaderProps) {
  const { project } = useProject()
  const { pathname } = useLocation()
  const index = flowIndexFor(pathname)
  const { saveStatus, savedAt } = useAssessment()
  const { theme, toggleTheme } = useTheme()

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
          <p className={styles.title}>{APP_NAME}</p>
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
        <div>
          <dt>Saved:</dt>
          <dd role="status" className={saveStatus === 'saved' ? styles.saved : styles.notSaved}>
            {saveStatus === 'unavailable'
              ? 'Not saved (browser storage unavailable)'
              : savedAt
                ? `On this device · ${timeFormat.format(savedAt)}`
                : 'On this device'}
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

      <button
        type="button"
        className={styles.themeToggle}
        onClick={toggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>
    </header>
  )
}
