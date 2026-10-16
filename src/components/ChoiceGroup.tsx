import { Check } from 'lucide-react'
import styles from './ChoiceGroup.module.css'

interface ChoiceGroupProps {
  name: string
  options: string[]
  value: string[]
  multiple?: boolean
  onChange: (value: string[]) => void
  'aria-labelledby'?: string
}

/** Selectable option tiles backed by native radios/checkboxes for keyboard + screen-reader support. */
export function ChoiceGroup({ name, options, value, multiple = false, onChange, ...aria }: ChoiceGroupProps) {
  const toggle = (option: string) => {
    if (!multiple) return onChange([option])
    onChange(value.includes(option) ? value.filter((v) => v !== option) : [...value, option])
  }

  return (
    <div className={styles.group} role={multiple ? 'group' : 'radiogroup'} {...aria}>
      {options.map((option) => {
        const checked = value.includes(option)
        return (
          <label key={option} className={`${styles.option} ${checked ? styles.checked : ''}`}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={option}
              checked={checked}
              onChange={() => toggle(option)}
              className={styles.input}
            />
            <span className={`${styles.indicator} ${multiple ? styles.square : styles.round}`} aria-hidden="true">
              {checked && (multiple ? <Check size={12} strokeWidth={3} /> : <span className={styles.dot} />)}
            </span>
            <span className={styles.label}>{option}</span>
          </label>
        )
      })}
    </div>
  )
}
