import { Search, CircleUserRound, Menu } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher'
import ThemeToggle from './ThemeToggle'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import './Topbar.css'

export default function Topbar({ onMenu }) {
  const { t } = useLanguage()

  return (
    <header className="topbar">
      <button className="topbar__menu" onClick={onMenu} aria-label={t.openMenu}>
        <Menu size={20} />
      </button>
      <label className="topbar__search">
        <input type="search" placeholder={t.searchPlaceholder} />
        <Search size={16} />
      </label>
      <div className="topbar__right">
        <ThemeToggle />
        <LanguageSwitcher />
        <Link to="/account" className="topbar__user" aria-label={t.account} title={t.account}>
          <CircleUserRound size={24} />
        </Link>
      </div>
    </header>
  )
}
