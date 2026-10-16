import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { ChoiceGroup } from '../components/ChoiceGroup'
import { TextArea } from '../components/TextArea'
import { isAnswerValid, type Answer } from './conversationState'
import type { QuestionConfig } from './questions'
import styles from './QuestionCard.module.css'

interface QuestionCardProps {
  question: QuestionConfig
  answer: Answer
  onChange: (answer: Answer) => void
  onContinue: () => void
  onBack?: () => void
}

export function QuestionCard({ question, answer, onChange, onContinue, onBack }: QuestionCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)
  const canContinue = isAnswerValid(question, answer)
  const promptId = `${question.id}-prompt`
  const { input } = question

  // Bring the active question into view and focus its first field
  useEffect(() => {
    const card = cardRef.current
    if (!card) return
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    const field = card.querySelector<HTMLTextAreaElement | HTMLInputElement>('textarea, input')
    field?.focus({ preventScroll: true })
    // When revisiting an answer, place the caret after the existing text
    if (field instanceof HTMLTextAreaElement) field.setSelectionRange(field.value.length, field.value.length)
  }, [question.id])

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && canContinue) {
      e.preventDefault()
      onContinue()
    }
  }

  const showNote =
    input.type !== 'text' && input.note && (!input.note.showWhen || answer.choices.includes(input.note.showWhen))

  return (
    <Card ref={cardRef} padding="lg" className={styles.card} onKeyDown={handleKeyDown}>
      <h2 id={promptId} className={styles.prompt}>
        {question.prompt}
      </h2>
      {question.supportingText && <p className={styles.supporting}>{question.supportingText}</p>}

      <div className={styles.field}>
        {input.type === 'text' ? (
          <TextArea
            size="lg"
            aria-labelledby={promptId}
            placeholder={input.placeholder}
            value={answer.text}
            onChange={(e) => onChange({ ...answer, text: e.target.value })}
          />
        ) : (
          <ChoiceGroup
            name={question.id}
            aria-labelledby={promptId}
            options={input.options}
            value={answer.choices}
            multiple={input.type === 'multi-choice'}
            onChange={(choices) => onChange({ ...answer, choices })}
          />
        )}

        {showNote && input.note && (
          <div className={styles.note}>
            <label htmlFor={`${question.id}-note`} className={styles.noteLabel}>
              {input.note.label}
            </label>
            <TextArea
              id={`${question.id}-note`}
              placeholder={input.note.placeholder}
              value={answer.text}
              onChange={(e) => onChange({ ...answer, text: e.target.value })}
            />
          </div>
        )}
      </div>

      <div className={styles.footer}>
        {onBack ? (
          <Button variant="ghost" iconLeft={<ArrowLeft size={16} />} onClick={onBack}>
            Back
          </Button>
        ) : (
          <span />
        )}
        <div className={styles.continue}>
          <span className={styles.hint}>⌘ / Ctrl + Enter</span>
          <Button iconRight={<ArrowRight size={16} />} disabled={!canContinue} onClick={onContinue}>
            Continue
          </Button>
        </div>
      </div>
    </Card>
  )
}
