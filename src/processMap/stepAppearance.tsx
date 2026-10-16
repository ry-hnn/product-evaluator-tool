import { CheckCircle2, CircleDot, Database, Mail, MessageSquareMore, Search, type LucideIcon } from 'lucide-react'
import type { StepIcon } from './processMapState'

export const STEP_ICONS: Record<StepIcon, LucideIcon> = {
  mail: Mail,
  search: Search,
  database: Database,
  message: MessageSquareMore,
  check: CheckCircle2,
  step: CircleDot,
}

/** Steps cycle through the palette so neighbours are always distinguishable. */
const TONES = ['green', 'amber', 'cyan', 'purple'] as const
export type StepTone = (typeof TONES)[number]

export function toneFor(index: number): StepTone {
  return TONES[index % TONES.length]
}
