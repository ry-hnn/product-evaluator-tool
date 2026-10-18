import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useConversation } from '../conversation/ConversationContext'
import { SAMPLE_ANSWERS } from '../conversation/sampleAnswers'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { SAMPLE_STEPS } from '../processMap/processMapState'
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
}

const AssessmentContext = createContext<AssessmentContextValue | null>(null)

/** Sits inside the project, questionnaire and map stores; saves them together whenever any changes. */
export function AssessmentProvider({ children, restoredAt }: { children: ReactNode; restoredAt: number | null }) {
  const { project, replaceProject } = useProject()
  const { state: conversation, dispatch: conversationDispatch } = useConversation()
  const { state: map, dispatch: mapDispatch } = useProcessMap()
  const [savedAt, setSavedAt] = useState(restoredAt)
  const [saveStatus, setSaveStatus] = useState<'saved' | 'unavailable'>('saved')
  const skipFirstSave = useRef(restoredAt !== null)

  useEffect(() => {
    // Don't rewrite (and re-timestamp) an assessment we just restored unchanged
    if (skipFirstSave.current) {
      skipFirstSave.current = false
      return
    }
    const at = saveAssessment({ project, conversation, processMap: map })
    if (at === null) {
      setSaveStatus('unavailable')
    } else {
      setSaveStatus('saved')
      setSavedAt(at)
    }
  }, [project, conversation, map])

  const startNewAssessment = useCallback(() => {
    clearAssessment()
    replaceProject(EMPTY_PROJECT)
    conversationDispatch({ type: 'reset' })
    mapDispatch({ type: 'replace', steps: [] })
  }, [replaceProject, conversationDispatch, mapDispatch])

  const loadDemo = useCallback(() => {
    conversationDispatch({ type: 'load', answers: SAMPLE_ANSWERS })
    mapDispatch({ type: 'replace', steps: SAMPLE_STEPS })
    if (!project.name.trim()) replaceProject(SAMPLE_PROJECT)
  }, [conversationDispatch, mapDispatch, project.name, replaceProject])

  return (
    <AssessmentContext.Provider value={{ saveStatus, savedAt, startNewAssessment, loadDemo }}>
      {children}
    </AssessmentContext.Provider>
  )
}

export function useAssessment() {
  const context = useContext(AssessmentContext)
  if (!context) throw new Error('useAssessment must be used within AssessmentProvider')
  return context
}
