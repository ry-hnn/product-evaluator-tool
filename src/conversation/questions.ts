/**
 * Guided conversation content.
 *
 * Question content lives here, separate from presentation, so this static
 * sequence can later be replaced by AI-generated follow-ups without
 * rebuilding the UI.
 */

export type QuestionId = 'goal' | 'process' | 'friction' | 'judgment' | 'risk' | 'information' | 'impact'

export interface NoteConfig {
  label: string
  placeholder: string
  /** Only show the note field when this option is selected. */
  showWhen?: string
}

export type QuestionInput =
  | { type: 'text'; placeholder: string }
  | { type: 'single-choice'; options: string[]; note?: NoteConfig }
  | { type: 'multi-choice'; options: string[]; note?: NoteConfig }

export interface QuestionConfig {
  id: QuestionId
  /** Short form of the question, shown in the answer history. */
  summary: string
  prompt: string
  supportingText?: string
  input: QuestionInput
  required: boolean
}

export const QUESTIONS: QuestionConfig[] = [
  {
    id: 'goal',
    summary: 'What are you trying to accomplish?',
    prompt: "What are you trying to accomplish, and what's getting in the way today?",
    input: {
      type: 'text',
      placeholder: "Describe the outcome you're trying to achieve and what's making it difficult today...",
    },
    required: true,
  },
  {
    id: 'process',
    summary: 'How does the process work today?',
    prompt: 'Walk me through the process from beginning to end. What happens first, and what happens next?',
    supportingText: "Don't worry about making it perfect. We'll organize it together.",
    input: {
      type: 'text',
      placeholder: 'First, a request comes in through... Then someone...',
    },
    required: true,
  },
  {
    id: 'friction',
    summary: 'Where does it take the most time?',
    prompt: 'Where does this process take the most time or create the most unnecessary work?',
    supportingText:
      'Think about delays, repetitive tasks, handoffs, rework, or anything that regularly slows things down.',
    input: {
      type: 'text',
      placeholder: 'Describe where things slow down or where work gets repeated...',
    },
    required: true,
  },
  {
    id: 'judgment',
    summary: 'Where is judgment required?',
    prompt: 'Which parts of this process require someone to make a decision or use their judgment?',
    supportingText:
      'These areas may need to remain human-led, even if other parts of the workflow can be automated.',
    input: {
      type: 'text',
      placeholder: 'For example: deciding whether to approve a refund, prioritizing urgent requests...',
    },
    required: true,
  },
  {
    id: 'risk',
    summary: 'What happens if it goes wrong?',
    prompt: 'What happens if this step is done incorrectly?',
    input: {
      type: 'single-choice',
      options: ['Low consequence', 'Moderate consequence', 'High consequence', 'It depends'],
      note: {
        label: 'Tell us more (optional)',
        placeholder: 'For example: a customer receives the wrong information, or an order ships late...',
      },
    },
    required: true,
  },
  {
    id: 'information',
    summary: 'What information is needed?',
    prompt: 'What information does someone need to complete this process?',
    supportingText:
      'For example: customer information, documents, emails, orders, schedules, records, or internal systems.',
    input: {
      type: 'text',
      placeholder: 'List the information, documents, or systems people rely on...',
    },
    required: true,
  },
  {
    id: 'impact',
    summary: 'What would matter most?',
    prompt: 'If you could significantly improve this process, what would matter most?',
    supportingText: 'Select all that apply.',
    input: {
      type: 'multi-choice',
      options: [
        'Save time',
        'Reduce cost',
        'Improve quality',
        'Improve customer experience',
        'Handle more volume',
        'Reduce errors',
        'Something else',
      ],
      note: {
        label: 'What else would matter?',
        placeholder: 'Describe the outcome that matters most...',
        showWhen: 'Something else',
      },
    },
    required: true,
  },
]
