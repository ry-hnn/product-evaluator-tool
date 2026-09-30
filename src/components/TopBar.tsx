import { Menu, User } from 'lucide-react'
import { CURRENT_EVALUATION } from '../navigation'
import { StatusIndicator } from './StatusIndicator'
import styles from './TopBar.module.css'

interface TopBarProps {
  onOpenNav: () => void
  navOpen: boolean
}

export function TopBar({ onOpenNav, navOpen }: TopBarProps) {
  return (
    <header className={styles.topbar}>
      <button
        type="button"
        className={styles.menu}
        onClick={onOpenNav}
        aria-label="Open navigation"
        aria-expanded={navOpen}
        aria-controls="app-sidebar"
      >
        <Menu size={20} />
      </button>

      <div className={styles.context}>
        <span className={styles.contextLabel}>Current Evaluation</span>
        <span className={styles.divider} aria-hidden="true">/</span>
        <span className={styles.contextName}>{CURRENT_EVALUATION.name}</span>
      </div>

      <div className={styles.right}>
        <StatusIndicator status="idle" label="Draft · Not started" />
        <button type="button" className={styles.avatar} aria-label="Account">
          <User size={16} strokeWidth={2} />
        </button>
      </div>
    </header>
  )
}
