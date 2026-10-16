import type { ComponentProps, HTMLAttributes } from 'react'
import styles from './Card.module.css'

interface CardProps extends ComponentProps<'div'> {
  padding?: 'md' | 'lg'
  muted?: boolean
}

export function Card({ padding = 'md', muted = false, className, ...rest }: CardProps) {
  const classes = [styles.card, styles[padding], muted && styles.muted, className].filter(Boolean).join(' ')
  return <div className={classes} {...rest} />
}

export function CardTitle({ className, ...rest }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={[styles.title, className].filter(Boolean).join(' ')} {...rest} />
}

export function CardDescription({ className, ...rest }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={[styles.description, className].filter(Boolean).join(' ')} {...rest} />
}
