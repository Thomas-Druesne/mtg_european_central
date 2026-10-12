import { ChevronDown, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Link, NavLink } from '../router/Router'
import { navItems } from '../data/navigation'
import { useLanguage } from '../i18n/LanguageContext'
import './Sidebar.css'

export default function Sidebar({ open, onToggle, onNavigate }) {
  const { t } = useLanguage()

  return (
    <>
      <aside className={`sidebar ${open ? '' : 'sidebar--closed'}`}>
        <Link to="/" className="sidebar__logo" onClick={onNavigate} aria-label="MTG European Central">
          <span className="sidebar__logo-full">
            MTG <span>EUROPEAN</span>
            <br />
            CENTRAL
          </span>
          <span className="sidebar__logo-mark" aria-hidden="true">
            MTG
            <span>EC</span>
          </span>
        </Link>
        <p className="sidebar__baseline">{t.footer.baseline}</p>

        <nav className="sidebar__nav">
          {navItems.map(({ key, icon: Icon, hasSub, to, wip }) => (
            <NavLink
              to={to || '#'}
              key={key}
              onClick={onNavigate}
              title={open ? undefined : t.nav[key]}
              aria-label={t.nav[key]}
              className={({ isActive }) => `sidebar__link ${to && isActive ? 'sidebar__link--active' : ''}`}
            >
              <Icon size={20} />
              <span>{t.nav[key]}</span>
              {wip && <em className="sidebar__wip" title="Work in progress">WIP</em>}
              {hasSub && <ChevronDown size={16} className="sidebar__chevron" />}
            </NavLink>
          ))}
        </nav>

        <button className="sidebar__toggle" onClick={onToggle} aria-label={t.toggleMenu}>
          {open ? <PanelLeftClose size={14} /> : <PanelLeftOpen size={14} />}
        </button>
      </aside>
      {open && <div className="sidebar__overlay" onClick={onToggle} />}
    </>
  )
}
