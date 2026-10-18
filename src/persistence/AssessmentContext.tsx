import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useConversation } from '../conversation/ConversationContext'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { draftStepsFromDescription } from '../processMap/draftFromDescription'
import { SAMPLE_STEPS, isSampleMap } from '../processMap/processMapState'
import { EMPTY_PROJECT, SAMPLE_PROJECT, useProject } from '../project/ProjectContext'
import { clearAssessment, saveAssessment } from './storage'

interface AssessmentContextValue {
  /** `unavailable` when the browser won't let us save (private mode, storage full, disabled). */
  saveStatus: 'saved' | 'unavailable'
  savedAt: number | null
  /** Clear everything, including the saved copy, and start with an empty map. */
  startNewAssessment: () => void
  /** Load the customer-service demo: sample answers, sample map, and sample project details if blank. */
  loadDemo: () => void
  /** Replace the map with steps drafted from the submitted Q2 answer. Returns how many were drafted. */
  draftMapFromAnswers: () => number
  /** Steps drafted most recently (shown once on the map), or null. */
  draftNotice: number | null
  dismissDraftNotice: () => void
}

/** How long to wait after the last change before saving. */
const SAVE_DELAY_MS = 400

const AssessmentContext = createContext<AssessmentContextValue | null>(null)

/** Sits inside the project, questionnaire and map stores; saves them together whenever any changes. */
export function AssessmentProvider({ children, restoredAt }: { children: ReactNode; restoredAt: number | null }) {
  const { project, replaceProject } = useProject()
  const { state: conversation, dispatch: conversationDispatch } = useConversation()
  const { state: map, dispatch: mapDispatch } = useProcessMap()
  const [savedAt, setSavedAt] = useState(restoredAt)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unavailable'>('saved')
  const skipFirstSave = useRef(restoredAt !== null)
  const [draftNotice, setDraftNotice] = useState<number | null>(null)
  const previousStatus = useRef(conversation.status)
  const skipNextAutoDraft = useRef(false)

  // Latest state, so a save triggered by leaving the page writes what's on screen
  const latest = useRef({ project, conversation, processMap: map })
  latest.current = { project, conversation, processMap: map }
  const pendingSave = useRef(false)

  const saveNow = useCallback(() => {
    pendingSave.current = false
    const at = saveAssessment(latest.current)
    if (at === null) {
      setSaveStatus('unavailable')
    } else {
      setSaveStatus('saved')
      setSavedAt(at)
    }
  }, [])

  // Save shortly after changes stop. Saving on every keystroke re-rendered the app so often that
  // fast typing could drop characters.
  useEffect(() => {
    // Don't rewrite (and re-timestamp) an assessment we just restored unchanged
    if (skipFirstSave.current) {
      skipFirstSave.current = false
      return
    }
    pendingSave.current = true
    const timer = window.setTimeout(saveNow, SAVE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [project, conversation, map, saveNow])

  // Don't lose the last few keystrokes when the tab is closed, refreshed, or hidden
  useEffect(() => {
    const flush = () => {
      if (pendingSave.current) saveNow()
    }
    const onVisibility = () => document.visibilityState === 'hidden' && flush()
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [saveNow])

  const processAnswer = conversation.completed.includes('process') ? conversation.answers.process.text : ''

  const draftMapFromAnswers = useCallback(() => {
    const steps = draftStepsFromDescription(processAnswer)
    if (steps.length) mapDispatch({ type: 'replace', steps })
    setDraftNotice(steps.length)
    return steps.length
  }, [processAnswer, mapDispatch])

  // When the questionnaire is finished, draft the map from Q2 unless the user already has their own map
  useEffect(() => {
    const was = previousStatus.current
    previousStatus.current = conversation.status
    if (was === 'complete' || conversation.status !== 'complete') return
    if (skipNextAutoDraft.current) {
      skipNextAutoDraft.current = false
      return
    }
    if (map.steps.length === 0 || isSampleMap(map.steps)) draftMapFromAnswers()
    // Deliberately keyed on status alone: react only to the questionnaire becoming complete
  }, [conversation.status])

  const startNewAssessment = useCallback(() => {
    clearAssessment()
    pendingSave.current = false
    setDraftNotice(null)
    replaceProject(EMPTY_PROJECT)
    conversationDispatch({ type: 'reset' })
    mapDispatch({ type: 'replace', steps: [] })
  }, [replaceProject, conversationDispatch, mapDispatch])

  const loadDemo = useCallback(() => {
    // The demo brings its own map; don't redraft it from the demo answers
    if (conversation.status !== 'complete') skipNextAutoDraft.current = true
    conversationDispatch({ type: 'load', answers: SAMPLE_ANSWERS })
    mapDispatch({ type: 'replace', steps: SAMPLE_STEPS })
    if (!project.name.trim()) replaceProject(SAMPLE_PROJECT)
  }, [conversation.status, conversationDispatch, mapDispatch, project.name, replaceProject])

  return (
    <AssessmentContext.Provider
      value={{
        saveStatus,
        savedAt,
        startNewAssessment,
        loadDemo,
        draftMapFromAnswers,
        draftNotice,
        dismissDraftNotice: () => setDraftNotice(null),
      }}
    >
      {children}
    </AssessmentContext.Provider>
  )
}

export function useAssessment() {
  const context = useContext(AssessmentContext)
  if (!context) throw new Error('useAssessment must be used within AssessmentProvider')
  return context
}
