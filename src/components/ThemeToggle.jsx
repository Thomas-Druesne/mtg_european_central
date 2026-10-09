import { useEffect } from 'react'
import { Moon, Sun } from 'lucide-react'
import { createStore } from '../data/localStore'
import { useLanguage } from '../i18n/LanguageContext'

// Thème sombre par défaut ; le choix est gardé dans le navigateur (appliqué avant le rendu par index.html).
const store = createStore('mtg-theme', 'dark')

export default function ThemeToggle() {
  const { t } = useLanguage()
  const theme = store.use()
  const light = theme === 'light'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  // Fondu enchaîné entre les deux thèmes (navigateurs sans View Transitions : changement direct).
  const toggle = () => {
    const next = light ? 'dark' : 'light'
    const apply = () => {
      document.documentElement.dataset.theme = next
      store.set(next)
    }
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) apply()
    else document.startViewTransition(apply)
  }

  return (
    <button type="button" className="topbar__user" onClick={toggle} aria-label={light ? t.darkMode : t.lightMode} title={light ? t.darkMode : t.lightMode}>
      {light ? <Moon size={20} /> : <Sun size={20} />}
    </button>
  )
}
