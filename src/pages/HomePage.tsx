import { ArrowRight, BarChart3, Home, List, MessagesSquare, Network } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card, CardDescription, CardTitle } from '../components/Card'
import { Panel } from '../components/Panel'
import { Section } from '../components/Section'
import styles from './HomePage.module.css'

const STAGES = [
  {
    title: 'Setup',
    icon: List,
    tone: 'green',
    description: 'Name the process you want to look at and the outcome you care about.',
  },
  {
    title: 'Answers',
    icon: MessagesSquare,
    tone: 'amber',
    description: 'Describe what you are trying to accomplish and what gets in the way today.',
  },
  {
    title: 'Process Map',
    icon: Network,
    tone: 'cyan',
    description: 'Review your workflow laid out step by step, and correct anything that looks off.',
  },
  {
    title: 'Evaluation',
    icon: BarChart3,
    tone: 'purple',
    description: 'See where better systems, automation, AI assistance, or human judgment fit best.',
  },
] as const

export function HomePage() {
  const navigate = useNavigate()

  return (
    <div className={styles.page}>
      <Panel icon={<Home size={32} />} title="Welcome" subtitle="Understand the business problem first. Decide where technology belongs second.">
        <Badge tone="accent">New assessment</Badge>
        <h2 className={styles.headline}>Find where AI can actually improve your business.</h2>
        <p className={styles.lede}>
          Describe a process, workflow, or business problem. We'll help identify where AI, automation, better
          systems, or human judgment make the most sense.
        </p>
        <div className={styles.actions}>
          <Button size="lg" iconRight={<ArrowRight size={18} />} onClick={() => navigate('/new-assessment')}>
            Start an evaluation
          </Button>
          <Button variant="link" onClick={() => navigate('/process-map')}>
            View an example
          </Button>
        </div>
        <p className={styles.footnote}>No AI expertise required.</p>

        <hr className={styles.rule} />

        <Section
          title="How an assessment works"
          description="Built for business owners, operations managers, and consultants."
        >
          <ol className={styles.stages}>
            {STAGES.map(({ title, icon: Icon, tone, description }, i) => (
              <li key={title}>
                <Card className={`${styles.stage} ${styles[tone]}`}>
                  <div className={styles.stageTop}>
                    <span className={styles.stageNumber}>{i + 1}</span>
                    <Icon size={22} className={styles.stageIcon} aria-hidden="true" />
                  </div>
                  <CardTitle className={styles.stageTitle}>{title}</CardTitle>
                  <CardDescription>{description}</CardDescription>
                </Card>
              </li>
            ))}
          </ol>
        </Section>
      </Panel>
    </div>
  )
}
