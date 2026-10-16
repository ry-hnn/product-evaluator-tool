import styles from './ConversationProgress.module.css'

interface ConversationProgressProps {
  total: number
  completedCount: number
  currentIndex: number
  isComplete: boolean
}

export function ConversationProgress({ total, completedCount, currentIndex, isComplete }: ConversationProgressProps) {
  const label = isComplete ? `All ${total} questions answered` : `Question ${currentIndex + 1} of ${total}`
  return (
    <div className={styles.progress}>
      <div className={styles.labels}>
        <span className={styles.stage}>Understand</span>
        <span className={styles.count} aria-live="polite">
          {label}
        </span>
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={completedCount}
        aria-label="Questions answered"
      >
        <div className={styles.fill} style={{ width: `${(completedCount / total) * 100}%` }} />
      </div>
    </div>
  )
}
