/**
 * Light / dark color theme. Dark is the default look; the choice is remembered on this device.
 * The theme is a `data-theme` attribute on <html>, which switches the color tokens in tokens.css.
 */
import { useEffect, useState } from 'react'

export type Theme = 'dark' | 'light'

const THEME_KEY = 'ai-product-evaluator:theme'

function readTheme(): Theme {
  try {
    return window.localStorage.getItem(THEME_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    // Some privacy settings throw on access
    return 'dark'
  }
}

function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
}

/** Call before the first render so a light-theme user doesn't see a flash of dark. */
export function applySavedTheme() {
  applyTheme(readTheme())
}

export function useTheme() {
  const [theme, setTheme] = useState(readTheme)

  useEffect(() => {
    applyTheme(theme)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // Not saved; the choice still applies until the page is reloaded
    }
  }, [theme])

  const toggleTheme = () => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  return { theme, toggleTheme }
}
