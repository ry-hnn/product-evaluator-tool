import { useEffect } from 'react'
import { MessagesSquare } from 'lucide-react'
import { Panel } from '../components/Panel'
import { useConversation } from '../conversation/ConversationContext'
import { GuidedConversation } from '../conversation/GuidedConversation'
import styles from './FlowPage.module.css'

export function QuestionnairePage() {
  const { state, dispatch } = useConversation()

  // Arriving here starts the conversation
  useEffect(() => {
    if (state.status === 'not_started') dispatch({ type: 'start' })
  }, [state.status, dispatch])

  return (
    <div className={styles.page}>
      <Panel icon={<MessagesSquare size={32} />} title="Questionnaire" subtitle="Understand your process">
        <GuidedConversation />
      </Panel>
    </div>
  )
}
