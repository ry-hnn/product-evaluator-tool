import type { Confidence, Recommendation } from './types'

export const CATEGORY: Record<Recommendation, { label: string; tone: string; definition: string }> = {
  automate: {
    label: 'Automate',
    tone: 'green',
    definition: 'Predictable, rule-based work that can run on its own with safeguards.',
  },
  'ai-assist': {
    label: 'AI Assist',
    tone: 'cyan',
    definition: 'AI interprets, sorts, summarizes, or drafts; a person reviews.',
  },
  'keep-human': {
    label: 'Keep Human',
    tone: 'amber',
    definition: 'Needs accountable judgment, authorization, or a sensitive decision.',
  },
  investigate: {
    label: 'Investigate',
    tone: 'purple',
    definition: 'Not enough is known yet to recommend a change.',
  },
}

export const CONFIDENCE_LABEL: Record<Confidence, string> = {
  high: 'High confidence',
  medium: 'Medium confidence',
  low: 'Low confidence',
}
