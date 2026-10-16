import type { ComponentProps } from 'react'
import styles from './TextArea.module.css'

type TextAreaProps = ComponentProps<'textarea'> & {
  size?: 'md' | 'lg'
}

export function TextArea({ size = 'md', className, ...rest }: TextAreaProps) {
  return <textarea className={[styles.textarea, styles[size], className].filter(Boolean).join(' ')} {...rest} />
}
