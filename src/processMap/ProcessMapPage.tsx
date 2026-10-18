import { useState } from 'react'
import { ArrowDown, Network, PlusCircle, SquarePen, Wand2, X } from 'lucide-react'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Panel } from '../components/Panel'
import { Toggle } from '../components/Toggle'
import { useConversation } from '../conversation/ConversationContext'
import { useAssessment } from '../persistence/AssessmentContext'
import { useProcessMap } from './ProcessMapContext'
import { isSampleMap, type ProcessStep } from './processMapState'
import { StepCard } from './StepCard'
import { StepDetails } from './StepDetails'
import { toneFor } from './stepAppearance'
import styles from './ProcessMapPage.module.css'

/** Drafting from Q2, plus reminders about steps that still need details. */
function DraftBar({ steps }: { steps: ProcessStep[] }) {
  const { state: conversation } = useConversation()
  const { draftMapFromAnswers, draftNotice, dismissDraftNotice } = useAssessment()
  const [confirming, setConfirming] = useState(false)
  const hasDescription = conversation.completed.includes('process') && conversation.answers.process.text.trim() !== ''
  const needDetails = steps.filter((s) => !s.inputs.trim() && !s.outputs.trim()).length
  // Replacing the untouched demo or an empty map needs no confirmation
  const wouldOverwrite = steps.length > 0 && !isSampleMap(steps)

  return (
    <div className={styles.draftBar}>
      {draftNotice !== null && (
        <div className={styles.notice} role="status">
          <p>
            {draftNotice > 0
              ? `Drafted ${draftNotice} step${draftNotice === 1 ? '' : 's'} from your process description. Review each one and add its inputs and outputs; the evaluation needs them.`
              : "Couldn't find separate steps in your process description. Add steps below, or reword your answer in the questionnaire (one action per sentence works best)."}
          </p>
          <button type="button" className={styles.dismiss} onClick={dismissDraftNotice} aria-label="Dismiss">
            <X size={16} />
          </button>
        </div>
      )}
      {draftNotice === null && needDetails > 0 && (
        <p className={styles.reminder}>
          {needDetails} step{needDetails === 1 ? ' still needs' : 's still need'} inputs and outputs before {needDetails === 1 ? 'it' : 'they'} can be
          evaluated. Select a step to add them.
        </p>
      )}
      {hasDescription ? (
        <Button
          variant="secondary"
          iconLeft={<Wand2 size={16} />}
          onClick={() => (wouldOverwrite ? setConfirming(true) : draftMapFromAnswers())}
        >
          Draft steps from your process description
        </Button>
      ) : (
        steps.length === 0 && (
          <p className={styles.reminder}>
            Tip: answer "How does the process work today?" in the questionnaire and the map will be drafted for you.
          </p>
        )
      )}
      <ConfirmDialog
        open={confirming}
        title="Replace the map?"
        message={`This replaces the ${steps.length} step${steps.length === 1 ? '' : 's'} on the map with steps drafted from your process description. Your edits to the current steps will be lost.`}
        confirmLabel="Replace with draft"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          draftMapFromAnswers()
          setConfirming(false)
        }}
      />
    </div>
  )
}

export function ProcessMapPage() {
  const { state, dispatch } = useProcessMap()
  const [editMode, setEditMode] = useState(true)
  const { steps, selectedId } = state
  const selectedIndex = steps.findIndex((s) => s.id === selectedId)
  const selected = steps[selectedIndex] ?? null

  return (
    <div className={styles.layout}>
      <Panel
        icon={<Network size={36} />}
        title="Process Map"
        subtitle={
          <>
            Visual representation of your current workflow {isSampleMap(steps) && <Badge>Sample data</Badge>}
          </>
        }
        actions={<Toggle label="Edit Mode" icon={<SquarePen size={18} />} checked={editMode} onChange={setEditMode} />}
      >
        <DraftBar steps={steps} />
        {steps.length === 0 ? (
          <p className={styles.empty}>No steps yet. Add the first step of your process to start the map.</p>
        ) : (
          <ol className={styles.steps}>
            {steps.map((step, i) => (
              <li key={step.id} className={styles.step}>
                <StepCard
                  step={step}
                  number={i + 1}
                  tone={toneFor(i)}
                  selected={step.id === selectedId}
                  editMode={editMode}
                  canMoveUp={i > 0}
                  canMoveDown={i < steps.length - 1}
                  onSelect={() => dispatch({ type: 'select', id: step.id })}
                  onMove={(direction) => dispatch({ type: 'move', id: step.id, direction })}
                  onRemove={() => dispatch({ type: 'remove', id: step.id })}
                />
                {i < steps.length - 1 && (
                  <ArrowDown size={22} strokeWidth={3} className={styles.arrow} aria-hidden="true" />
                )}
              </li>
            ))}
          </ol>
        )}

        {editMode && (
          <button type="button" className={styles.addStep} onClick={() => dispatch({ type: 'insert', afterId: null })}>
            <PlusCircle size={26} strokeWidth={1.75} aria-hidden="true" />
            Add New Step
          </button>
        )}
      </Panel>

      <StepDetails
        step={selected}
        number={selectedIndex + 1}
        total={steps.length}
        editMode={editMode}
        onNavigate={(direction) => {
          const target = steps[selectedIndex + direction]
          if (target) dispatch({ type: 'select', id: target.id })
        }}
        onSave={(step) => dispatch({ type: 'save', step })}
        onAddBelow={() => selected && dispatch({ type: 'insert', afterId: selected.id })}
        onRemove={() => selected && dispatch({ type: 'remove', id: selected.id })}
      />
    </div>
  )
}
