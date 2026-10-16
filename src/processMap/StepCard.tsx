import { useEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, MoreVertical, Trash2 } from 'lucide-react'
import { firstLine, type ProcessStep } from './processMapState'
import { STEP_ICONS, type StepTone } from './stepAppearance'
import styles from './StepCard.module.css'

interface StepCardProps {
  step: ProcessStep
  number: number
  tone: StepTone
  selected: boolean
  editMode: boolean
  canMoveUp: boolean
  canMoveDown: boolean
  onSelect: () => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}

export function StepCard({ step, number, tone, selected, editMode, canMoveUp, canMoveDown, onSelect, onMove, onRemove }: StepCardProps) {
  const Icon = STEP_ICONS[step.icon]

  return (
    <article className={`${styles.card} ${styles[tone]} ${selected ? styles.selected : ''}`}>
      <span className={styles.number} aria-hidden="true">
        {number}
      </span>
      <Icon size={40} strokeWidth={1.5} className={styles.icon} aria-hidden="true" />

      <div className={styles.main}>
        <h3 className={styles.title}>
          {/* Stretched button: the whole card selects the step */}
          <button type="button" className={styles.select} onClick={onSelect} aria-pressed={selected}>
            <span className="visually-hidden">Step {number}: </span>
            {step.name || 'Untitled step'}
          </button>
        </h3>
        {step.description && <p className={styles.description}>{step.description}</p>}

        <dl className={styles.meta}>
          <div>
            <dt>Responsible</dt>
            <dd>{step.responsible || '—'}</dd>
          </div>
          <div>
            <dt>Input</dt>
            <dd>{firstLine(step.inputs) || '—'}</dd>
          </div>
          <div>
            <dt>Output</dt>
            <dd>{firstLine(step.outputs) || '—'}</dd>
          </div>
        </dl>
      </div>

      {editMode && (
        <StepMenu
          stepName={step.name}
          canMoveUp={canMoveUp}
          canMoveDown={canMoveDown}
          onMove={onMove}
          onRemove={onRemove}
        />
      )}
    </article>
  )
}

interface StepMenuProps {
  stepName: string
  canMoveUp: boolean
  canMoveDown: boolean
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}

function StepMenu({ stepName, canMoveUp, canMoveDown, onMove, onRemove }: StepMenuProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointer = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const run = (action: () => void) => () => {
    action()
    setOpen(false)
  }

  return (
    <div className={styles.menuWrap} ref={ref}>
      <button
        type="button"
        className={styles.menuButton}
        aria-label={`Options for ${stepName || 'step'}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <MoreVertical size={18} />
      </button>
      {open && (
        <div className={styles.menu} role="menu">
          <button type="button" role="menuitem" disabled={!canMoveUp} onClick={run(() => onMove(-1))}>
            <ArrowUp size={14} /> Move up
          </button>
          <button type="button" role="menuitem" disabled={!canMoveDown} onClick={run(() => onMove(1))}>
            <ArrowDown size={14} /> Move down
          </button>
          <button type="button" role="menuitem" className={styles.danger} onClick={run(onRemove)}>
            <Trash2 size={14} /> Remove step
          </button>
        </div>
      )}
    </div>
  )
}
