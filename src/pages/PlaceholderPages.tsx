import { GitBranch, Lightbulb, ListChecks } from 'lucide-react'
import { Badge } from '../components/Badge'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { PreviewSkeleton } from '../components/PreviewSkeleton'

export function ProcessMapPage() {
  return (
    <>
      <PageHeader title="Process Map" description="A step-by-step view of how work moves through this process today." />
      <EmptyState
        icon={<GitBranch size={22} strokeWidth={1.75} />}
        title="Your process map will appear here"
        description="Once we understand your current workflow, we'll visualize it here."
        meta={<Badge>Available after Understand</Badge>}
      >
        <PreviewSkeleton variant="flow" />
      </EmptyState>
    </>
  )
}

export function OpportunitiesPage() {
  return (
    <>
      <PageHeader
        title="Opportunities"
        description="Where better systems, automation, AI assistance, or human judgment fit best."
      />
      <EmptyState
        icon={<Lightbulb size={22} strokeWidth={1.75} />}
        title="AI opportunities will appear here"
        description="We'll evaluate each process step and identify where automation, AI assistance, or human judgment may make sense."
        meta={<Badge>Available after Map</Badge>}
      >
        <PreviewSkeleton variant="list" />
      </EmptyState>
    </>
  )
}

export function ActionPlanPage() {
  return (
    <>
      <PageHeader title="Action Plan" description="Prioritized recommendations and concrete next steps." />
      <EmptyState
        icon={<ListChecks size={22} strokeWidth={1.75} />}
        title="Your action plan will appear here"
        description="Recommended opportunities and next steps will appear here after your process has been evaluated."
        meta={<Badge>Available after Prioritize</Badge>}
      >
        <PreviewSkeleton variant="checklist" />
      </EmptyState>
    </>
  )
}
