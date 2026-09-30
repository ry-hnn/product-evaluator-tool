import { X } from 'lucide-react'
import { NAV_ITEMS, EVALUATION_STEPS, CURRENT_EVALUATION } from '../navigation'
import { NavItem } from './NavItem'
import { ProgressSteps } from './ProgressSteps'
import styles from './Sidebar.module.css'

interface SidebarProps {
  open: boolean
  onClose: () => void
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <aside id="app-sidebar" className={`${styles.sidebar} ${open ? styles.open : ''}`} aria-label="Primary">
      <div className={styles.brand}>
        <BrandMark />
        <span className={styles.brandName}>AI Product Evaluator</span>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close navigation">
          <X size={18} />
        </button>
      </div>

      <nav className={styles.nav}>
        {NAV_ITEMS.map((item) => (
          <NavItem key={item.path} to={item.path} label={item.label} icon={item.icon} />
        ))}
      </nav>

      <div className={styles.progress}>
        <p className={styles.sectionLabel}>Current evaluation</p>
        <ProgressSteps steps={EVALUATION_STEPS} currentIndex={CURRENT_EVALUATION.currentStepIndex} />
      </div>
    </aside>
  )
}

function BrandMark() {
  return (
    <svg className={styles.mark} width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="var(--color-accent)" />
      <path d="M9 11h14M9 16h9M9 21h5" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}
