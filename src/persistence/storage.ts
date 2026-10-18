/**
 * Saves the current assessment in the browser so a refresh doesn't lose work.
 *
 * Data stays on this device and browser only. Anything missing, damaged, or
 * from an incompatible version is ignored and the app starts fresh instead.
 */
import type { Answer, ConversationState } from '../conversation/conversationState'
import { QUESTIONS, type QuestionId } from '../conversation/questions'
import type { ProcessMapState, ProcessStep, StepIcon } from '../processMap/processMapState'
import type { Project } from '../project/ProjectContext'

export const STORAGE_KEY = 'ai-product-evaluator:assessment'
/** Bump when the saved shape changes; older saves are then ignored rather than misread. */
export const STORAGE_VERSION = 1

export interface SavedAssessment {
  version: typeof STORAGE_VERSION
  savedAt: number
  project: Project
  conversation: ConversationState
  processMap: ProcessMapState
}

/** The subset of the Web Storage API we use, so tests can pass an in-memory version. */
export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null
  } catch {
    // Some privacy settings throw on access
    return null
  }
}

// --- validation -----------------------------------------------------------

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isStringArray = (v: unknown): v is string[] => Array.isArray(v) && v.every(isString)

const QUESTION_IDS = new Set<string>(QUESTIONS.map((q) => q.id))
const STEP_ICONS = new Set<StepIcon>(['mail', 'search', 'database', 'message', 'check', 'step'])
const STATUSES = new Set(['not_started', 'in_progress', 'complete'])

function isProject(v: unknown): v is Project {
  return isObject(v) && isString(v.name) && isString(v.processType) && isString(v.businessGoal)
}

function isAnswer(v: unknown): v is Answer {
  return isObject(v) && isString(v.text) && isStringArray(v.choices)
}

function isConversation(v: unknown): v is ConversationState {
  if (!isObject(v) || !STATUSES.has(v.status as string)) return false
  if (typeof v.currentIndex !== 'number' || v.currentIndex < 0 || v.currentIndex > QUESTIONS.length) return false
  if (!isObject(v.answers) || !QUESTIONS.every((q) => isAnswer((v.answers as Record<string, unknown>)[q.id]))) return false
  return isStringArray(v.completed) && v.completed.every((id) => QUESTION_IDS.has(id))
}

function isStep(v: unknown): v is ProcessStep {
  return (
    isObject(v) &&
    isString(v.id) &&
    isString(v.name) &&
    isString(v.description) &&
    isString(v.responsible) &&
    isString(v.inputs) &&
    isString(v.outputs) &&
    STEP_ICONS.has(v.icon as StepIcon)
  )
}

function isProcessMap(v: unknown): v is ProcessMapState {
  return isObject(v) && Array.isArray(v.steps) && v.steps.every(isStep) && (v.selectedId === null || isString(v.selectedId))
}

/** Parse saved JSON, returning null for anything that isn't a valid, current-version save. */
export function parseSaved(raw: string | null): SavedAssessment | null {
  if (!raw) return null
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isObject(data) || data.version !== STORAGE_VERSION || typeof data.savedAt !== 'number') return null
  if (!isProject(data.project) || !isConversation(data.conversation) || !isProcessMap(data.processMap)) return null

  // Keep only answers for questions that exist, and a selection that still points at a step
  const conversation = data.conversation
  const answers = Object.fromEntries(QUESTIONS.map((q) => [q.id, conversation.answers[q.id]])) as Record<QuestionId, Answer>
  const map = data.processMap
  const selectedId = map.steps.some((s) => s.id === map.selectedId) ? map.selectedId : (map.steps[0]?.id ?? null)

  return {
    version: STORAGE_VERSION,
    savedAt: data.savedAt,
    project: data.project,
    conversation: { ...conversation, answers },
    processMap: { steps: map.steps, selectedId },
  }
}

// --- read / write ---------------------------------------------------------

export function loadAssessment(storage: StorageLike | null = browserStorage()): SavedAssessment | null {
  try {
    return parseSaved(storage?.getItem(STORAGE_KEY) ?? null)
  } catch {
    return null
  }
}

/** Returns the save time, or null if the browser refused (storage full, disabled, private mode…). */
export function saveAssessment(
  data: Omit<SavedAssessment, 'version' | 'savedAt'>,
  storage: StorageLike | null = browserStorage(),
  now = Date.now(),
): number | null {
  if (!storage) return null
  try {
    const saved: SavedAssessment = { version: STORAGE_VERSION, savedAt: now, ...data }
    storage.setItem(STORAGE_KEY, JSON.stringify(saved))
    return now
  } catch {
    return null
  }
}

export function clearAssessment(storage: StorageLike | null = browserStorage()): void {
  try {
    storage?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do; the next save will overwrite it anyway
  }
}
