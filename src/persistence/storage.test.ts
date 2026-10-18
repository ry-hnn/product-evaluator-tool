import { describe, expect, it } from 'vitest'
import { conversationReducer, createInitialState } from '../conversation/conversationState'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import {
  EMPTY_PROCESS_MAP,
  INITIAL_PROCESS_MAP,
  SAMPLE_STEPS,
  isSampleMap,
  processMapReducer,
} from '../processMap/processMapState'
import { EMPTY_PROJECT, SAMPLE_PROJECT } from '../project/ProjectContext'
import {
  STORAGE_KEY,
  STORAGE_VERSION,
  clearAssessment,
  loadAssessment,
  parseSaved,
  saveAssessment,
  type StorageLike,
} from './storage'

function memoryStorage(initial: Record<string, string> = {}): StorageLike & { data: Record<string, string> } {
  const data = { ...initial }
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v
    },
    removeItem: (k) => {
      delete data[k]
    },
  }
}

function inProgressAssessment() {
  let conversation = conversationReducer(createInitialState(), { type: 'start' })
  conversation = conversationReducer(conversation, { type: 'update', id: 'goal', answer: { text: 'Faster invoices', choices: [] } })
  conversation = conversationReducer(conversation, { type: 'continue' })
  // A draft that hasn't been submitted yet should survive a refresh too
  conversation = conversationReducer(conversation, { type: 'update', id: 'process', answer: { text: 'Draft text', choices: [] } })
  let processMap = processMapReducer(INITIAL_PROCESS_MAP, { type: 'insert', afterId: 'step-1' })
  processMap = processMapReducer(processMap, { type: 'save', step: { ...processMap.steps[1], name: 'Check for spam' } })
  return { project: { ...SAMPLE_PROJECT, name: 'Invoice Approval' }, conversation, processMap }
}

describe('saving and restoring', () => {
  it('restores exactly what was saved', () => {
    const storage = memoryStorage()
    const assessment = inProgressAssessment()
    const savedAt = saveAssessment(assessment, storage, 1_700_000_000_000)
    expect(savedAt).toBe(1_700_000_000_000)

    const restored = loadAssessment(storage)
    expect(restored).toEqual({ version: STORAGE_VERSION, savedAt, ...assessment })
    expect(restored?.conversation.answers.process.text).toBe('Draft text')
    expect(restored?.conversation.completed).toEqual(['goal'])
    expect(restored?.processMap.steps[1].name).toBe('Check for spam')
  })

  it('returns nothing when nothing has been saved', () => {
    expect(loadAssessment(memoryStorage())).toBeNull()
  })

  it('reports a failed save instead of throwing', () => {
    const full: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {},
    }
    expect(saveAssessment(inProgressAssessment(), full)).toBeNull()
    expect(saveAssessment(inProgressAssessment(), null)).toBeNull()
  })

  it('clears the saved copy', () => {
    const storage = memoryStorage()
    saveAssessment(inProgressAssessment(), storage)
    clearAssessment(storage)
    expect(storage.data[STORAGE_KEY]).toBeUndefined()
    expect(loadAssessment(storage)).toBeNull()
  })
})

describe('damaged or incompatible saves start fresh', () => {
  const valid = () => JSON.parse(JSON.stringify({ version: STORAGE_VERSION, savedAt: 1, ...inProgressAssessment() }))

  it.each([
    ['not JSON', '{oops'],
    ['an older version', JSON.stringify({ ...valid(), version: 0 })],
    ['a missing project', JSON.stringify({ ...valid(), project: undefined })],
    ['a broken answer', JSON.stringify({ ...valid(), conversation: { ...valid().conversation, answers: { goal: 'text' } } })],
    ['an unknown question id', JSON.stringify({ ...valid(), conversation: { ...valid().conversation, completed: ['nope'] } })],
    ['a malformed step', JSON.stringify({ ...valid(), processMap: { steps: [{ id: 1 }], selectedId: null } })],
    ['an array', '[]'],
  ])('ignores %s', (_, raw) => {
    expect(parseSaved(raw)).toBeNull()
    expect(loadAssessment(memoryStorage({ [STORAGE_KEY]: raw }))).toBeNull()
  })

  it('fixes a selection that points at a step that no longer exists', () => {
    const raw = JSON.stringify({ ...valid(), processMap: { ...valid().processMap, selectedId: 'gone' } })
    expect(parseSaved(raw)?.processMap.selectedId).toBe('step-1')
  })
})

describe('new assessment and demo', () => {
  it('resets the questionnaire to empty', () => {
    const answered = conversationReducer(createInitialState(), { type: 'load', answers: SAMPLE_ANSWERS })
    expect(conversationReducer(answered, { type: 'reset' })).toEqual(createInitialState())
  })

  it('starts a new assessment with an empty map and blank project', () => {
    const map = processMapReducer(INITIAL_PROCESS_MAP, { type: 'replace', steps: [] })
    expect(map).toEqual(EMPTY_PROCESS_MAP)
    expect(EMPTY_PROJECT).toMatchObject({ name: '', businessGoal: '' })
  })

  it('loads the demo map and recognises it as the sample', () => {
    const map = processMapReducer(EMPTY_PROCESS_MAP, { type: 'replace', steps: SAMPLE_STEPS })
    expect(isSampleMap(map.steps)).toBe(true)
    expect(map.selectedId).toBe('step-1')
    const edited = processMapReducer(map, { type: 'save', step: { ...map.steps[0], name: 'Changed' } })
    expect(isSampleMap(edited.steps)).toBe(false)
  })

  it('gives new steps ids that never collide with existing ones', () => {
    let map = processMapReducer(INITIAL_PROCESS_MAP, { type: 'insert', afterId: null })
    map = processMapReducer(map, { type: 'insert', afterId: null })
    const ids = map.steps.map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
