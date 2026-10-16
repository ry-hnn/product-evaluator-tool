import { Button } from '../components/Button'
import { formatAnswer, type Answer } from './conversationState'
import type { QuestionConfig } from './questions'
import styles from './AnswerSummary.module.css'

interface AnswerSummaryProps {
  number: number
  question: QuestionConfig
  answer: Answer
  onEdit: () => void
}

/** A compact, subdued record of an answered question. */
export function AnswerSummary({ number, question, answer, onEdit }: AnswerSummaryProps) {
  return (
    <div className={styles.summary}>
      <span className={styles.number}>{String(number).padStart(2, '0')}</span>
      <div className={styles.body}>
        <p className={styles.question}>{question.summary}</p>
        <p className={styles.answer}>{formatAnswer(question, answer)}</p>
      </div>
      <Button variant="link" className={styles.edit} onClick={onEdit} aria-label={`Edit: ${question.summary}`}>
        Edit
      </Button>
    </div>
  )
}
