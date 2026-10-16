import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppHeader } from './AppHeader'
import { FlowFooter } from './FlowFooter'
import { Sidebar } from './Sidebar'
import styles from './AppShell.module.css'

export function AppShell() {
  const [navOpen, setNavOpen] = useState(false)
  const { pathname } = useLocation()

  // Close the drawer whenever the route changes
  useEffect(() => setNavOpen(false), [pathname])

  useEffect(() => {
    if (!navOpen) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen])

  return (
    <div className={styles.shell}>
      <AppHeader navOpen={navOpen} onOpenNav={() => setNavOpen(true)} />
      <div className={styles.body}>
        <Sidebar open={navOpen} onClose={() => setNavOpen(false)} />
        {navOpen && <div className={styles.scrim} onClick={() => setNavOpen(false)} aria-hidden="true" />}
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
      <FlowFooter />
    </div>
  )
}
