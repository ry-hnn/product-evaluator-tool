import { BarChart3, Home, List, MessagesSquare, Network, type LucideIcon } from 'lucide-react'

export interface FlowStep {
  path: string
  /** Label in the sidebar navigation */
  navLabel: string
  /** Label in the bottom stepper */
  stepLabel: string
  icon: LucideIcon
}

/** The assessment flow, in order. Drives the sidebar, header status and bottom stepper. */
export const FLOW_STEPS: FlowStep[] = [
  { path: '/new-assessment', navLabel: 'New Assessment', stepLabel: 'Setup', icon: List },
  { path: '/questionnaire', navLabel: 'Questionnaire', stepLabel: 'Answers', icon: MessagesSquare },
  { path: '/process-map', navLabel: 'Process Map', stepLabel: 'Process Map', icon: Network },
  { path: '/evaluation', navLabel: 'Evaluation', stepLabel: 'Evaluation', icon: BarChart3 },
]

export const HOME = { path: '/', label: 'Home', icon: Home }

export function flowIndexFor(pathname: string) {
  return FLOW_STEPS.findIndex((step) => step.path === pathname)
}
