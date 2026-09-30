import { ClipboardList, GitBranch, Lightbulb, ListChecks, type LucideIcon } from 'lucide-react'

export interface NavDestination {
  path: string
  label: string
  icon: LucideIcon
}

/** Ordered to mirror the evaluation workflow: Evaluation → Process Map → Opportunities → Action Plan. */
export const NAV_ITEMS: NavDestination[] = [
  { path: '/evaluation', label: 'Evaluation', icon: ClipboardList },
  { path: '/process-map', label: 'Process Map', icon: GitBranch },
  { path: '/opportunities', label: 'Opportunities', icon: Lightbulb },
  { path: '/action-plan', label: 'Action Plan', icon: ListChecks },
]

export const EVALUATION_STEPS = ['Understand', 'Map', 'Evaluate', 'Prioritize', 'Act'] as const

/** Placeholder evaluation context until real evaluations exist (Phase 1, Step 2+). */
export const CURRENT_EVALUATION = {
  name: 'Customer Service Workflow',
  currentStepIndex: 0,
}
