import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { PageHeader } from '../components/PageHeader'
import { AnswerSummary } from './AnswerSummary'
import { ConversationProgress } from './ConversationProgress'
import { useConversation } from './ConversationContext'
import { QuestionCard } from './QuestionCard'
import { QUESTIONS } from './questions'
import styles from './GuidedConversation.module.css'

export function GuidedConversation() {
  const { state, dispatch } = useConversation()
  const isComplete = state.status === 'complete'

  return (
    <div className={styles.workspace}>
      <PageHeader
        eyebrow="Understand your process"
        title="Let's understand what's happening today."
        description="We'll start by understanding the outcome you're trying to achieve and how the process currently works."
      />

      <ConversationProgress
        total={QUESTIONS.length}
        completedCount={state.completed.length}
        currentIndex={state.currentIndex}
        isComplete={isComplete}
      />

      {/* Questions render in order: answered ones compact, the active one expanded, upcoming ones hidden */}
      <ol className={styles.flow}>
        {QUESTIONS.map((question, index) => {
          const answer = state.answers[question.id]
          if (index === state.currentIndex) {
            return (
              <li key={question.id} className={styles.active}>
                <QuestionCard
                  question={question}
                  answer={answer}
                  onChange={(next) => dispatch({ type: 'update', id: question.id, answer: next })}
                  onContinue={() => dispatch({ type: 'continue' })}
                  onBack={index > 0 ? () => dispatch({ type: 'back' }) : undefined}
                />
              </li>
            )
          }
          if (!state.completed.includes(question.id)) return null
          return (
            <li key={question.id} className={styles.answered}>
              <AnswerSummary
                number={index + 1}
                question={question}
                answer={answer}
                onEdit={() => dispatch({ type: 'edit', id: question.id })}
              />
            </li>
          )
        })}
      </ol>

      {isComplete && <CompletionCard onBack={() => dispatch({ type: 'back' })} />}
    </div>
  )
}

function CompletionCard({ onBack }: { onBack: () => void }) {
  const navigate = useNavigate()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [])

  return (
    <Card ref={ref} padding="lg" className={styles.completion}>
      <CheckCircle2 size={24} strokeWidth={1.75} className={styles.completionIcon} aria-hidden="true" />
      <h2 className={styles.completionTitle}>We've got what we need to understand the process.</h2>
      <p className={styles.completionText}>
        Next, we'll organize your workflow into a visual process map so you can review it before we evaluate where
        improvements may make sense.
      </p>
      <div className={styles.completionActions}>
        <Button size="lg" iconRight={<ArrowRight size={16} />} onClick={() => navigate('/process-map')}>
          Review Process Map
        </Button>
        <Button variant="ghost" onClick={onBack}>
          Back to last question
        </Button>
      </div>
    </Card>
  )
}
