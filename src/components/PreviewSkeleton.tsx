import styles from './PreviewSkeleton.module.css'

interface PreviewSkeletonProps {
  variant: 'flow' | 'list' | 'checklist'
}

/** A faint, non-interactive outline of what a page will eventually contain. */
export function PreviewSkeleton({ variant }: PreviewSkeletonProps) {
  if (variant === 'flow') {
    return (
      <div className={styles.flow} aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={styles.flowItem}>
            <div className={styles.node}>
              <span className={styles.line} style={{ width: '70%' }} />
              <span className={styles.line} style={{ width: '45%' }} />
            </div>
            {i < 3 && <span className={styles.connector} />}
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className={styles.list} aria-hidden="true">
      {[80, 64, 72].map((w, i) => (
        <div key={i} className={styles.row}>
          <span className={variant === 'checklist' ? styles.checkbox : styles.chip} />
          <span className={styles.line} style={{ width: `${w}%` }} />
        </div>
      ))}
    </div>
  )
}
