import { QUESTIONS, type QuestionConfig, type QuestionId } from './questions'

/** `text` holds the written answer, or the optional note for choice questions. */
export interface Answer {
  text: string
  choices: string[]
}

export type ConversationStatus = 'not_started' | 'in_progress' | 'complete'

export interface ConversationState {
  status: ConversationStatus
  /** Index of the active question. Equals QUESTIONS.length once complete. */
  currentIndex: number
  answers: Record<QuestionId, Answer>
  /** Questions the user has submitted with Continue. */
  completed: QuestionId[]
}

export type ConversationAction =
  | { type: 'start' }
  | { type: 'update'; id: QuestionId; answer: Answer }
  | { type: 'continue' }
  | { type: 'back' }
  | { type: 'edit'; id: QuestionId }
  /** Replace every answer at once, e.g. with demonstration data. */
  | { type: 'load'; answers: Record<QuestionId, Answer> }
  /** Clear everything for a new assessment. */
  | { type: 'reset' }

export const EMPTY_ANSWER: Answer = { text: '', choices: [] }

export function createInitialState(): ConversationState {
  return {
    status: 'not_started',
    currentIndex: 0,
    answers: Object.fromEntries(QUESTIONS.map((q) => [q.id, EMPTY_ANSWER])) as Record<QuestionId, Answer>,
    completed: [],
  }
}

export function isAnswerValid(question: QuestionConfig, answer: Answer): boolean {
  if (!question.required) return true
  return question.input.type === 'text' ? answer.text.trim().length > 0 : answer.choices.length > 0
}

/** Only answers the user has submitted count; drafts in progress are ignored. */
export function submittedAnswers(state: ConversationState): Partial<Record<QuestionId, Answer>> {
  return Object.fromEntries(state.completed.map((id) => [id, state.answers[id]]))
}

/** Readable one-line version of an answer for the history list. */
export function formatAnswer(question: QuestionConfig, answer: Answer): string {
  if (question.input.type === 'text') return answer.text.trim()
  const note = answer.text.trim()
  const choices = answer.choices.join(', ')
  return note ? `${choices} — ${note}` : choices
}

/**
 * Leaving a question (Back / Edit) keeps whatever was typed, but if a
 * previously submitted answer was cleared, it no longer counts as completed.
 */
function leaveCurrent(state: ConversationState): ConversationState {
  const question = QUESTIONS[state.currentIndex]
  if (!question || isAnswerValid(question, state.answers[question.id])) return state
  return { ...state, completed: state.completed.filter((id) => id !== question.id) }
}

export function conversationReducer(state: ConversationState, action: ConversationAction): ConversationState {
  switch (action.type) {
    case 'start':
      return state.status === 'not_started' ? { ...state, status: 'in_progress' } : state

    case 'update':
      return { ...state, answers: { ...state.answers, [action.id]: action.answer } }

    case 'continue': {
      const question = QUESTIONS[state.currentIndex]
      if (!question || !isAnswerValid(question, state.answers[question.id])) return state
      const completed = state.completed.includes(question.id) ? state.completed : [...state.completed, question.id]
      // Go to the first unanswered question; after an edit this returns the user to where they left off
      const next = QUESTIONS.findIndex((q) => !completed.includes(q.id))
      return next === -1
        ? { ...state, completed, status: 'complete', currentIndex: QUESTIONS.length }
        : { ...state, completed, status: 'in_progress', currentIndex: next }
    }

    case 'back': {
      if (state.currentIndex === 0) return state
      return { ...leaveCurrent(state), status: 'in_progress', currentIndex: state.currentIndex - 1 }
    }

    case 'edit': {
      const index = QUESTIONS.findIndex((q) => q.id === action.id)
      if (index === -1) return state
      return { ...leaveCurrent(state), status: 'in_progress', currentIndex: index }
    }

    case 'reset':
      return createInitialState()

    case 'load': {
      const completed = QUESTIONS.filter((q) => isAnswerValid(q, action.answers[q.id])).map((q) => q.id)
      const next = QUESTIONS.findIndex((q) => !completed.includes(q.id))
      return {
        status: next === -1 ? 'complete' : 'in_progress',
        currentIndex: next === -1 ? QUESTIONS.length : next,
        answers: action.answers,
        completed,
      }
    }
  }
}
