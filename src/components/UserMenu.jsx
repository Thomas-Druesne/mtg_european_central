import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import Avatar from './Avatar'
import { Link } from '../router/Router'
import { useProfile } from '../data/profile'
import { useLanguage } from '../i18n/LanguageContext'
import './UserMenu.css'

const STUFF = [
  ['/deckbuilding', 'deckbuilding'],
  ['/collection', 'collection'],
  ['/wishlist', 'wishlist'],
]
const SETTINGS = ['preferences', 'profile', 'connections', 'blocking', 'security', 'display']

/** Menu du compte : accès direct à mes decks, collection, wishlist et à chaque page de paramètres. */
export default function UserMenu() {
  const { t } = useLanguage()
  const profile = useProfile()
  const [open, setOpen] = useState(false)
  const root = useRef(null)
  const m = t.settings.menu

  // Clic ailleurs ou Échap : fermeture.
  useEffect(() => {
    if (!open) return
    const away = (e) => !root.current?.contains(e.target) && setOpen(false)
    const esc = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', away)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', away)
      document.removeEventListener('keydown', esc)
    }
  }, [open])

  const item = (to, label) => (
    <Link key={to} to={to} className="user-menu__item" onClick={() => setOpen(false)} tabIndex={open ? 0 : -1}>
      {label}
    </Link>
  )

  return (
    <div className="user-menu" ref={root}>
      <button type="button" className="user-menu__button" aria-haspopup="menu" aria-expanded={open} aria-label={t.account} title={t.account} onClick={() => setOpen((o) => !o)}>
        <Avatar image={profile.avatarImage} name={profile.name || t.profile.guest} />
        <ChevronDown size={14} />
      </button>
      <div className={`user-menu__panel${open ? ' is-open' : ''}`} role="menu" inert={!open}>
        <p className="user-menu__title">{m.stuff}</p>
        {STUFF.map(([to, key]) => item(to, t.nav[key]))}
        <p className="user-menu__title">{m.profileSettings}</p>
        {item('/account', m.profile)}
        {SETTINGS.map((key) => item(`/account/${key}`, t.settings.cards[key][0]))}
        <hr />
        {item('/login', m.signIn)}
        <button type="button" className="user-menu__item user-menu__item--out" disabled title={m.signOutHint} tabIndex={open ? 0 : -1}>
          <LogOut size={15} /> {m.signOut}
        </button>
      </div>
    </div>
  )
}
