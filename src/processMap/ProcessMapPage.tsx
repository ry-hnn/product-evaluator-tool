import { useState } from 'react'
import { ArrowDown, Network, PlusCircle, SquarePen } from 'lucide-react'
import { Badge } from '../components/Badge'
import { Panel } from '../components/Panel'
import { Toggle } from '../components/Toggle'
import { useProcessMap } from './ProcessMapContext'
import { isSampleMap } from './processMapState'
import { StepCard } from './StepCard'
import { StepDetails } from './StepDetails'
import { toneFor } from './stepAppearance'
import styles from './ProcessMapPage.module.css'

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
