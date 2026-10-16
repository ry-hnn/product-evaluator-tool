import { ChevronRight, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import styles from './NavItem.module.css'

interface NavItemProps {
  to: string
  label: string
  icon: LucideIcon
  number?: number
}

export function NavItem({ to, label, icon: Icon, number }: NavItemProps) {
  return (
    <NavLink to={to} end className={({ isActive }) => (isActive ? `${styles.item} ${styles.active}` : styles.item)}>
      <Icon size={22} strokeWidth={2} aria-hidden="true" className={styles.icon} />
      <span className={styles.label}>
        {number !== undefined && <span className={styles.number}>{number}.</span>}
        {label}
      </span>
      <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
    </NavLink>
  )
}
