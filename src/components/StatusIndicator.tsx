import styles from './StatusIndicator.module.css'

interface StatusIndicatorProps {
  status: 'idle' | 'active'
  label: string
}

export function StatusIndicator({ status, label }: StatusIndicatorProps) {
  return (
    <span className={styles.status} role="status">
      <span className={`${styles.dot} ${styles[status]}`} aria-hidden="true" />
      {label}
    </span>
  )
}
