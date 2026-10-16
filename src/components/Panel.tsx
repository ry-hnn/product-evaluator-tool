import type { ComponentProps, ReactNode } from 'react'
import styles from './Panel.module.css'

interface PanelProps extends Omit<ComponentProps<'section'>, 'title'> {
  icon: ReactNode
  title: string
  subtitle?: ReactNode
  actions?: ReactNode
  /** "paper" renders a cream body, used for detail/editing panels */
  tone?: 'dark' | 'paper'
}

/** A framed region with an icon + title bar, as used for every main area of the app. */
export function Panel({ icon, title, subtitle, actions, tone = 'dark', className, children, ...rest }: PanelProps) {
  return (
    <section className={[styles.panel, styles[tone], className].filter(Boolean).join(' ')} {...rest}>
      <header className={styles.header}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        <div className={styles.titles}>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  )
}
