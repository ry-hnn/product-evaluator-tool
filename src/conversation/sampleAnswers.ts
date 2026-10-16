import type { Answer } from './conversationState'
import type { QuestionId } from './questions'

/**
 * Demonstration answers for the sample customer-service email workflow.
 * Only loaded when the user explicitly asks for them.
 */
export const SAMPLE_ANSWERS: Record<QuestionId, Answer> = {
  goal: {
    text: 'Reply to customer emails within 4 hours. Today it often takes two days because emails sit in a shared inbox and people spend too long gathering order details.',
    choices: [],
  },
  process: {
    text: 'A customer emails the support inbox. Someone reads it, works out what kind of request it is and how urgent it is, looks up the customer and their order in the CRM, writes a reply, and logs the conversation in the CRM.',
    choices: [],
  },
  friction: {
    text: 'Looking up order details and customer history takes the most time, and the same lookups are repeated for every email. Classifying requests is inconsistent between people.',
    choices: [],
  },
  judgment: {
    text: 'Deciding whether to approve refunds over $100 and handling complaints from upset customers.',
    choices: [],
  },
  risk: {
    text: 'A wrong reply or an incorrect refund costs money and damages trust.',
    choices: ['Moderate consequence'],
  },
  information: {
    text: 'The customer email, order history and shipping status from the CRM, our refund policy, and previous conversations with the customer.',
    choices: [],
  },
  impact: {
    text: '',
    choices: ['Save time', 'Improve customer experience', 'Reduce errors'],
  },
}
