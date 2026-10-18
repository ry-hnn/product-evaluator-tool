import { createContext, useCallback, useContext, useReducer, useState, type ReactNode } from 'react'
import {
  INITIAL_PROCESS_MAP,
  processMapReducer,
  type ProcessMapAction,
  type ProcessMapState,
} from './processMapState'

interface ProcessMapContextValue {
  state: ProcessMapState
  dispatch: (action: ProcessMapAction) => void
  updatedAt: number | null
}

const ProcessMapContext = createContext<ProcessMapContextValue | null>(null)

interface ProcessMapProviderProps {
  children: ReactNode
  initial?: ProcessMapState
  initialUpdatedAt?: number | null
}

export function ProcessMapProvider({ children, initial = INITIAL_PROCESS_MAP, initialUpdatedAt = null }: ProcessMapProviderProps) {
  const [state, baseDispatch] = useReducer(processMapReducer, initial)
  const [updatedAt, setUpdatedAt] = useState<number | null>(initialUpdatedAt)

  const dispatch = useCallback((action: ProcessMapAction) => {
    baseDispatch(action)
    if (action.type !== 'select') setUpdatedAt(Date.now())
  }, [])

  return <ProcessMapContext.Provider value={{ state, dispatch, updatedAt }}>{children}</ProcessMapContext.Provider>
}

export function useProcessMap() {
  const context = useContext(ProcessMapContext)
  if (!context) throw new Error('useProcessMap must be used within ProcessMapProvider')
  return context
}
