import { useState } from 'react'
import { ArrowLeft, ArrowRight, Compass } from 'lucide-react'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardDescription, CardTitle } from '../components/Card'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { Section } from '../components/Section'
import styles from './EvaluationPage.module.css'

const STAGES = [
  {
    step: '01',
    title: 'Understand',
    description: 'Describe what you are trying to accomplish and what gets in the way today.',
  },
  {
    step: '02',
    title: 'Map',
    description: 'See your current workflow laid out step by step, as it actually runs.',
  },
  {
    step: '03',
    title: 'Evaluate',
    description: 'Each step is assessed for better systems, automation, AI assistance, or human judgment.',
  },
  {
    step: '04',
    title: 'Act',
    description: 'Get a prioritized plan with clear next steps, not a list of tools.',
  },
]

export function EvaluationPage() {
  const [started, setStarted] = useState(false)

  if (started) {
    return (
      <>
        <PageHeader
          eyebrow="Step 01 · Understand"
          title="Understand the process"
          description="Every evaluation begins with the business problem, not the technology."
        />
        <EmptyState
          icon={<Compass size={22} strokeWidth={1.75} />}
          title="Guided discovery begins here"
          description="The first question we'll explore together: What are you trying to accomplish, and what's getting in the way today?"
        >
          <Button variant="secondary" iconLeft={<ArrowLeft size={16} />} onClick={() => setStarted(false)}>
            Back
          </Button>
        </EmptyState>
      </>
    )
  }

  return (
    <>
      <Card padding="lg" className={styles.start}>
        <Badge tone="accent">New evaluation</Badge>
        <h1 className={styles.headline}>Find where AI can actually improve your business.</h1>
        <p className={styles.lede}>
          Describe a process, workflow, or business problem. We'll help identify where AI, automation, better
          systems, or human judgment make the most sense.
        </p>
        <div className={styles.actions}>
          <Button size="lg" iconRight={<ArrowRight size={16} />} onClick={() => setStarted(true)}>
            Start an evaluation
          </Button>
          <Button variant="link">View an example</Button>
        </div>
        <p className={styles.footnote}>No AI expertise required.</p>
      </Card>

      <Section
        title="How an evaluation works"
        description="Built for business owners, operations managers, and consultants. Understand the business problem first. Decide where technology belongs second."
      >
        <ol className={styles.stages}>
          {STAGES.map((stage) => (
            <li key={stage.step}>
              <Card className={styles.stage}>
                <span className={styles.stageNumber}>{stage.step}</span>
                <CardTitle>{stage.title}</CardTitle>
                <CardDescription>{stage.description}</CardDescription>
              </Card>
            </li>
          ))}
        </ol>
      </Section>
    </>
  )
}
