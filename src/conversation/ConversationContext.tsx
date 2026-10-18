import { createContext, useCallback, useContext, useReducer, useState, type ReactNode } from 'react'
import {
  conversationReducer,
  createInitialState,
  type ConversationAction,
  type ConversationState,
} from './conversationState'

interface ConversationContextValue {
  state: ConversationState
  dispatch: (action: ConversationAction) => void
  updatedAt: number | null
}

const ConversationContext = createContext<ConversationContextValue | null>(null)

/** Holds the evaluation conversation above the router so answers survive navigation. */
interface ConversationProviderProps {
  children: ReactNode
  initial?: ConversationState
  initialUpdatedAt?: number | null
}

export function ConversationProvider({ children, initial, initialUpdatedAt = null }: ConversationProviderProps) {
  const [state, baseDispatch] = useReducer(conversationReducer, initial, (restored) => restored ?? createInitialState())
  const [updatedAt, setUpdatedAt] = useState<number | null>(initialUpdatedAt)

  const dispatch = useCallback((action: ConversationAction) => {
    baseDispatch(action)
    setUpdatedAt(Date.now())
  }, [])

  return <ConversationContext.Provider value={{ state, dispatch, updatedAt }}>{children}</ConversationContext.Provider>
}

export function useConversation() {
  const context = useContext(ConversationContext)
  if (!context) throw new Error('useConversation must be used within ConversationProvider')
  return context
}
