export type StepIcon = 'mail' | 'search' | 'database' | 'message' | 'check' | 'step'

export interface ProcessStep {
  id: string
  name: string
  description: string
  responsible: string
  /** One item per line; the first line is shown on the map card. */
  inputs: string
  outputs: string
  icon: StepIcon
}

export const RESPONSIBLE_OPTIONS = [
  'Email System',
  'Support Team',
  'CRM System',
  'Operations Team',
  'Manager',
  'Customer',
]

/** Static sample workflow. Not yet generated from questionnaire answers. */
export const SAMPLE_STEPS: ProcessStep[] = [
  {
    id: 'step-1',
    name: 'Receive Customer Email',
    description: 'A customer sends an email with a request or question.',
    responsible: 'Email System',
    inputs: 'Incoming email',
    outputs: 'Email in inbox',
    icon: 'mail',
  },
  {
    id: 'step-2',
    name: 'Identify and Classify Request',
    description: 'Review the email, determine the type of request and priority.',
    responsible: 'Support Team',
    inputs: 'Email content\nCustomer context (if available)\nPrevious interactions',
    outputs: 'Classified request\n(Priority, type, required action)',
    icon: 'search',
  },
  {
    id: 'step-3',
    name: 'Retrieve Customer / Order Information',
    description: 'Look up relevant customer details or order information in the CRM.',
    responsible: 'CRM System',
    inputs: 'Customer ID, order #',
    outputs: 'Customer/order data',
    icon: 'database',
  },
  {
    id: 'step-4',
    name: 'Prepare and Send Response',
    description: 'Draft a response (with approval if needed) and send it to the customer.',
    responsible: 'Support Team',
    inputs: 'Customer data, request',
    outputs: 'Response sent',
    icon: 'message',
  },
  {
    id: 'step-5',
    name: 'Update CRM',
    description: 'Record the interaction and outcome in the CRM system for future reference.',
    responsible: 'CRM System',
    inputs: 'Response details',
    outputs: 'CRM updated',
    icon: 'check',
  },
]

export interface ProcessMapState {
  steps: ProcessStep[]
  selectedId: string | null
}

export type ProcessMapAction =
  | { type: 'select'; id: string }
  | { type: 'save'; step: ProcessStep }
  | { type: 'insert'; afterId: string | null }
  | { type: 'remove'; id: string }
  | { type: 'move'; id: string; direction: -1 | 1 }
  /** Swap in a whole map, e.g. an empty one for a new assessment or the demo steps. */
  | { type: 'replace'; steps: ProcessStep[] }

/** Unique across page loads, so restored maps never get duplicate step ids. */
function newStepId(): string {
  return `step-${crypto.randomUUID()}`
}

function newStep(): ProcessStep {
  return {
    id: newStepId(),
    name: 'New Step',
    description: '',
    responsible: RESPONSIBLE_OPTIONS[1],
    inputs: '',
    outputs: '',
    icon: 'step',
  }
}

export const INITIAL_PROCESS_MAP: ProcessMapState = { steps: SAMPLE_STEPS, selectedId: 'step-2' }

export const EMPTY_PROCESS_MAP: ProcessMapState = { steps: [], selectedId: null }

export function processMapReducer(state: ProcessMapState, action: ProcessMapAction): ProcessMapState {
  switch (action.type) {
    case 'select':
      return { ...state, selectedId: action.id }

    case 'save':
      return { ...state, steps: state.steps.map((s) => (s.id === action.step.id ? action.step : s)) }

    case 'insert': {
      const step = newStep()
      const index = action.afterId === null ? state.steps.length - 1 : state.steps.findIndex((s) => s.id === action.afterId)
      const steps = [...state.steps.slice(0, index + 1), step, ...state.steps.slice(index + 1)]
      return { steps, selectedId: step.id }
    }

    case 'remove': {
      const index = state.steps.findIndex((s) => s.id === action.id)
      if (index === -1) return state
      const steps = state.steps.filter((s) => s.id !== action.id)
      // Select the neighbour so the details panel stays useful
      const neighbour = steps[Math.min(index, steps.length - 1)]
      return { steps, selectedId: neighbour?.id ?? null }
    }

    case 'replace':
      return { steps: action.steps, selectedId: action.steps[0]?.id ?? null }

    case 'move': {
      const index = state.steps.findIndex((s) => s.id === action.id)
      const target = index + action.direction
      if (index === -1 || target < 0 || target >= state.steps.length) return state
      const steps = [...state.steps]
      ;[steps[index], steps[target]] = [steps[target], steps[index]]
      return { ...state, steps }
    }
  }
}

/** True when the map is exactly the untouched demo workflow. */
export function isSampleMap(steps: ProcessStep[]): boolean {
  return JSON.stringify(steps) === JSON.stringify(SAMPLE_STEPS)
}

/** First line of a multi-line field, for compact display. */
export function firstLine(value: string) {
  return value.split('\n')[0].trim()
}
