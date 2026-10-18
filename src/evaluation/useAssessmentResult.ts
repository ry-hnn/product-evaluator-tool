import { useMemo } from 'react'
import { useConversation } from '../conversation/ConversationContext'
import { submittedAnswers } from '../conversation/conversationState'
import { useProcessMap } from '../processMap/ProcessMapContext'
import { useProject } from '../project/ProjectContext'
import { evaluateProcess } from './evaluateProcess'

/** The current assessment, recomputed from submitted answers and the map. Shared by the Evaluation screen and the report. */
export function useAssessmentResult() {
  const { project } = useProject()
  const { state: conversation } = useConversation()
  const { state: map } = useProcessMap()
  return useMemo(
    () =>
      evaluateProcess({
        businessGoal: project.businessGoal,
        answers: submittedAnswers(conversation),
        steps: map.steps,
      }),
    [project.businessGoal, conversation, map.steps],
  )
}
