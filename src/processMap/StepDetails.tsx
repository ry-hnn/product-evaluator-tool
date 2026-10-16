import { useState } from 'react'
import { Check, ChevronDown, ChevronLeft, ChevronRight, FileText, Plus, Trash2, User } from 'lucide-react'
import { Button } from '../components/Button'
import { Panel } from '../components/Panel'
import { RESPONSIBLE_OPTIONS, type ProcessStep } from './processMapState'
import styles from './StepDetails.module.css'

interface StepDetailsProps {
  step: ProcessStep | null
  number: number
  total: number
  editMode: boolean
  onNavigate: (direction: -1 | 1) => void
  onSave: (step: ProcessStep) => void
  onAddBelow: () => void
  onRemove: () => void
}

export function StepDetails(props: StepDetailsProps) {
  return (
    <Panel icon={<FileText size={30} />} title="Step Details" tone="paper" className={styles.panel}>
      {props.step ? (
        // Re-mount the form per step so the draft resets when the selection changes
        <StepForm key={props.step.id} {...props} step={props.step} />
      ) : (
        <p className={styles.empty}>Select a step on the map to see its details.</p>
      )}
    </Panel>
  )
}

function StepForm({ step, number, total, editMode, onNavigate, onSave, onAddBelow, onRemove }: StepDetailsProps & { step: ProcessStep }) {
  const [draft, setDraft] = useState(step)
  const dirty = JSON.stringify(draft) !== JSON.stringify(step)
  const set = (changes: Partial<ProcessStep>) => setDraft((d) => ({ ...d, ...changes }))
  const readOnly = !editMode
  const options = RESPONSIBLE_OPTIONS.includes(draft.responsible) ? RESPONSIBLE_OPTIONS : [draft.responsible, ...RESPONSIBLE_OPTIONS]

  return (
    <form
      className={styles.form}
      onSubmit={(e) => {
        e.preventDefault()
        if (dirty) onSave(draft)
      }}
    >
      <div className={styles.pager}>
        <button type="button" className={styles.pageButton} onClick={() => onNavigate(-1)} disabled={number === 1} aria-label="Previous step">
          <ChevronLeft size={18} />
        </button>
        <p className={styles.pageLabel} aria-live="polite">
          Step <strong>{number}</strong> of {total}
        </p>
        <button type="button" className={styles.pageButton} onClick={() => onNavigate(1)} disabled={number === total} aria-label="Next step">
          <ChevronRight size={18} />
        </button>
      </div>

      <label className={styles.label} htmlFor="step-name">
        Step name
      </label>
      <input id="step-name" className={styles.control} value={draft.name} readOnly={readOnly} onChange={(e) => set({ name: e.target.value })} />

      <label className={styles.label} htmlFor="step-description">
        Description
      </label>
      <textarea
        id="step-description"
        className={`${styles.control} ${styles.area}`}
        rows={4}
        value={draft.description}
        readOnly={readOnly}
        onChange={(e) => set({ description: e.target.value })}
      />

      <label className={styles.label} htmlFor="step-responsible">
        Responsible
      </label>
      <div className={styles.selectWrap}>
        <User size={16} className={styles.selectIcon} aria-hidden="true" />
        <select
          id="step-responsible"
          className={`${styles.control} ${styles.select}`}
          value={draft.responsible}
          disabled={readOnly}
          onChange={(e) => set({ responsible: e.target.value })}
        >
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <ChevronDown size={16} className={styles.chevron} aria-hidden="true" />
      </div>

      <label className={styles.label} htmlFor="step-inputs">
        Input / Dependencies
      </label>
      <textarea
        id="step-inputs"
        className={`${styles.control} ${styles.area}`}
        rows={4}
        placeholder="One item per line"
        value={draft.inputs}
        readOnly={readOnly}
        onChange={(e) => set({ inputs: e.target.value })}
      />

      <label className={styles.label} htmlFor="step-outputs">
        Output / Result
      </label>
      <textarea
        id="step-outputs"
        className={`${styles.control} ${styles.area}`}
        rows={3}
        placeholder="One item per line"
        value={draft.outputs}
        readOnly={readOnly}
        onChange={(e) => set({ outputs: e.target.value })}
      />

      <hr className={styles.rule} />

      {editMode ? (
        <div className={styles.actions}>
          <Button type="submit" size="lg" iconLeft={<Check size={18} />} disabled={!dirty} className={styles.action}>
            {dirty ? 'Save Changes' : 'Saved'}
          </Button>
          <Button variant="secondary" size="lg" iconLeft={<Plus size={18} />} onClick={onAddBelow} className={`${styles.action} ${styles.outline}`}>
            Add Step Below
          </Button>
          <Button variant="danger" size="lg" iconLeft={<Trash2 size={18} />} onClick={onRemove} className={styles.action}>
            Remove Step
          </Button>
        </div>
      ) : (
        <p className={styles.readOnlyNote}>Turn on Edit Mode to change this step.</p>
      )}
    </form>
  )
}
