import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import styles from './NavItem.module.css'

interface NavItemProps {
  to: string
  label: string
  icon: LucideIcon
}

export function NavItem({ to, label, icon: Icon }: NavItemProps) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => (isActive ? `${styles.item} ${styles.active}` : styles.item)}
    >
      <Icon size={18} strokeWidth={1.75} aria-hidden="true" className={styles.icon} />
      <span>{label}</span>
    </NavLink>
  )
}
