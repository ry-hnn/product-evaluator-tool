import { BarChart3 } from 'lucide-react'
import { Badge } from '../components/Badge'
import { EmptyState } from '../components/EmptyState'
import { Panel } from '../components/Panel'
import { PreviewSkeleton } from '../components/PreviewSkeleton'
import styles from './FlowPage.module.css'

export function EvaluationPage() {
  return (
    <div className={styles.page}>
      <Panel
        icon={<BarChart3 size={32} />}
        title="Evaluation"
        subtitle="Where better systems, automation, AI assistance, or human judgment fit best"
      >
        <EmptyState
          icon={<BarChart3 size={22} strokeWidth={1.75} />}
          title="Opportunities will appear here"
          description="We'll evaluate each process step and identify where automation, AI assistance, or human judgment may make sense."
          meta={<Badge>Coming in the next phase</Badge>}
        >
          <PreviewSkeleton variant="list" />
        </EmptyState>
      </Panel>
    </div>
  )
}
