import { Check } from 'lucide-react'
import styles from './ProgressSteps.module.css'

interface ProgressStepsProps {
  steps: readonly string[]
  currentIndex: number
}

export function ProgressSteps({ steps, currentIndex }: ProgressStepsProps) {
  return (
    <ol className={styles.list}>
      {steps.map((step, i) => {
        const state = i < currentIndex ? 'complete' : i === currentIndex ? 'current' : 'upcoming'
        return (
          <li
            key={step}
            className={`${styles.step} ${styles[state]}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className={styles.marker} aria-hidden="true">
              {state === 'complete' ? <Check size={12} strokeWidth={2.5} /> : String(i + 1).padStart(2, '0')}
            </span>
            <span className={styles.label}>{step}</span>
          </li>
        )
      })}
    </ol>
  )
}
