import { Menu } from 'lucide-react'
import LanguageSwitcher from './LanguageSwitcher'
import SiteSearch from './SiteSearch'
import ThemeToggle from './ThemeToggle'
import UserMenu from './UserMenu'
import { useLanguage } from '../i18n/LanguageContext'
import './Topbar.css'

export default function Topbar({ onMenu }) {
  const { t } = useLanguage()

  return (
    <header className="topbar">
      <button className="topbar__menu" onClick={onMenu} aria-label={t.openMenu}>
        <Menu size={20} />
      </button>
      <SiteSearch />
      <div className="topbar__right">
        <ThemeToggle />
        <LanguageSwitcher />
        <UserMenu />
      </div>
    </header>
  )
}
