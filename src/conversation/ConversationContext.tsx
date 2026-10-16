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
export function ConversationProvider({ children }: { children: ReactNode }) {
  const [state, baseDispatch] = useReducer(conversationReducer, undefined, createInitialState)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)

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
