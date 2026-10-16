import type { ReactNode } from 'react'
import styles from './Toggle.module.css'

interface ToggleProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  icon?: ReactNode
}

/** Labelled on/off switch, e.g. "Edit Mode  [ON]". */
export function Toggle({ checked, onChange, label, icon }: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`${styles.toggle} ${checked ? styles.on : ''}`}
      onClick={() => onChange(!checked)}
    >
      {icon}
      <span className={styles.label}>{label}</span>
      <span className={styles.track} aria-hidden="true">
        <span className={styles.state}>{checked ? 'ON' : 'OFF'}</span>
        <span className={styles.thumb} />
      </span>
    </button>
  )
}
