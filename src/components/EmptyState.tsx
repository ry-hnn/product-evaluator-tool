import type { ReactNode } from 'react'
import styles from './EmptyState.module.css'

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  meta?: ReactNode
  children?: ReactNode
}

/** A deliberate "nothing here yet" state: framed, quiet, and explanatory. */
export function EmptyState({ icon, title, description, meta, children }: EmptyStateProps) {
  return (
    <div className={styles.empty}>
      <div className={styles.icon} aria-hidden="true">{icon}</div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      {meta && <div className={styles.meta}>{meta}</div>}
      {children && <div className={styles.children}>{children}</div>}
    </div>
  )
}
