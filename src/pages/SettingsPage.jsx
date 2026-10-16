import { useState } from 'react'
import Avatar from '../components/Avatar'
import { ArrowLeft, ChevronRight, LayoutGrid, Lock, Pencil, Settings, Trash2, Ban, User, Users } from 'lucide-react'
import { Link } from '../router/Router'
import Dialog from '../components/Dialog'
import Dropdown from '../components/Dropdown'
import { cleanHandle, readImage, saveProfile, useProfile } from '../data/profile'
import { savePrefs, usePrefs } from '../data/prefs'
import { useLanguage } from '../i18n/LanguageContext'
import { languages } from '../i18n/translations'
import './SettingsPage.css'

const symbol = (s) => `https://svgs.scryfall.io/card-symbols/${s}.svg`
const bannerOf = (color) => (color === 'accent' || !color ? 'var(--accent)' : color)
const SOCIALS = ['X', 'Facebook', 'Instagram', 'YouTube', 'Twitch', 'TikTok', 'Spotify', 'Patreon', 'Discord']
const SECTIONS = { preferences: Settings, profile: User, connections: Users, blocking: Ban, security: Lock, display: LayoutGrid }

/** Quatre cartes d'accès aux paramètres, sous le profil. */
export function SettingsHub() {
  const { t } = useLanguage()
  return (
    <ul className="settings-hub">
      {Object.entries(SECTIONS).map(([key, Icon]) => (
        <li key={key}>
          <Link to={`/account/${key}`} className="settings-card">
            <Icon size={30} />
            <strong>
              {t.settings.cards[key][0]} <ChevronRight size={16} />
            </strong>
            <span>{t.settings.cards[key][1]}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

// Choix unique en pastilles (une pastille cochée à la fois).
function Choice({ legend, options, value, onChange }) {
  return (
    <fieldset className="settings-field">
      <legend>{legend}</legend>
      <div className="settings-chips">
        {options.map(([v, label]) => (
          <label key={v} className={value === v ? 'is-on' : ''}>
            <input type="radio" name={legend} checked={value === v} onChange={() => onChange(v)} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  )
}

const Switch = ({ label, checked, onChange }) => (
  <label className="settings-switch">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span aria-hidden="true" />
    {label}
  </label>
)

function Preferences() {
  const { t, lang, setLang } = useLanguage()
  const s = t.settings
  return (
    <div className="settings-form">
      <div className="settings-field">
        <span className="settings-label">{s.prefs.language}</span>
        <Dropdown label={s.prefs.language} value={lang} onChange={setLang} options={languages.map((l) => ({ value: l.code, label: l.label }))} />
        <small>{s.prefs.languageHint}</small>
      </div>
    </div>
  )
}

function Profile() {
  const { t } = useLanguage()
  const s = t.settings
  const p = s.profile
  const stored = useProfile()
  const [form, setForm] = useState(() => ({
    name: stored.name || '',
    pronouns: stored.pronouns || '',
    identity: stored.identity || [],
    bio: stored.bio || '',
    links: stored.links || {},
    showCollection: Boolean(stored.showCollection),
    color: stored.color || 'accent',
  }))
  const [saved, setSaved] = useState(false)
  const [imageError, setImageError] = useState(false)
  // Les images sont enregistrées dès qu'elles changent (contrairement au reste du formulaire).
  const pickImage = async (key, file, maxSide) => {
    if (!file) return
    try {
      saveProfile({ [key]: await readImage(file, maxSide) })
      setImageError(false)
    } catch {
      setImageError(true)
    }
  }
  const set = (k, v) => {
    setSaved(false)
    setForm((f) => ({ ...f, [k]: v }))
  }
  const submit = (e) => {
    e.preventDefault()
    saveProfile({ ...form, name: form.name.trim() })
    setSaved(true)
  }

  return (
    <form className="settings-form" onSubmit={submit}>
      <div className="settings-field">
        <span className="settings-label">{p.images}</span>
        <div className="settings-preview" style={{ '--banner': bannerOf(form.color), ...(stored.bannerImage && { '--image': `url(${stored.bannerImage})` }) }}>
          <div className="settings-preview__tools">
            {stored.bannerImage && (
              <button type="button" className="settings-pict" title={p.remove} aria-label={p.remove} onClick={() => saveProfile({ bannerImage: '' })}>
                <Trash2 size={15} />
              </button>
            )}
            <label className="settings-pict" title={p.bannerImage}>
              <input type="file" accept="image/*" aria-label={p.bannerImage} onChange={(e) => pickImage('bannerImage', e.target.files[0], 1600)} />
              <Pencil size={15} />
            </label>
          </div>
          <span className="settings-avatar">
            <Avatar image={stored.avatarImage} name={form.name || t.profile.guest} />
            <label className="settings-pict settings-avatar__edit" title={p.avatarImage}>
              <input type="file" accept="image/*" aria-label={p.avatarImage} onChange={(e) => pickImage('avatarImage', e.target.files[0], 400)} />
              <Pencil size={14} />
            </label>
            {stored.avatarImage && (
              <button type="button" className="settings-pict settings-avatar__remove" title={p.remove} aria-label={p.remove} onClick={() => saveProfile({ avatarImage: '' })}>
                <Trash2 size={14} />
              </button>
            )}
          </span>
        </div>
        <small>{imageError ? p.imageError : p.imagesNote}</small>
      </div>

      <label className="settings-field">
        <span className="settings-label">{p.username}</span>
        <input type="text" value={stored.handle || 'invite'} disabled />
        <small>{p.usernameNote}</small>
      </label>
      <label className="settings-field">
        <span className="settings-label">{p.display}</span>
        <input type="text" value={form.name} maxLength={30} onChange={(e) => set('name', e.target.value)} />
      </label>
      <label className="settings-field">
        <span className="settings-label">
          {p.pronouns} <em>({p.optional})</em>
        </span>
        <input type="text" value={form.pronouns} maxLength={30} onChange={(e) => set('pronouns', e.target.value)} />
        <small>{p.examples}</small>
      </label>

      <fieldset className="settings-field">
        <legend>{p.identity}</legend>
        <div className="settings-swatches">
          {['W', 'U', 'B', 'R', 'G', 'C'].map((c) => (
            <label key={c} className={form.identity.includes(c) ? 'is-on' : ''} title={s.display.colors[c]}>
              <input type="checkbox" checked={form.identity.includes(c)} onChange={() => set('identity', form.identity.includes(c) ? form.identity.filter((x) => x !== c) : [...form.identity, c])} />
              <img src={symbol(c)} alt={s.display.colors[c]} />
            </label>
          ))}
        </div>
      </fieldset>

      <label className="settings-field">
        <span className="settings-label">{p.bio}</span>
        <textarea rows={6} maxLength={500} value={form.bio} onChange={(e) => set('bio', e.target.value)} />
      </label>

      <fieldset className="settings-field">
        <legend>{p.links}</legend>
        {SOCIALS.map((name) => (
          <label key={name} className="settings-link">
            <span>{name}</span>
            <input type="url" value={form.links[name] || ''} placeholder="https://" onChange={(e) => set('links', { ...form.links, [name]: e.target.value })} />
          </label>
        ))}
      </fieldset>

      <div className="settings-field">
        <span className="settings-label">{p.other}</span>
        <Switch label={p.showCollection} checked={form.showCollection} onChange={(v) => set('showCollection', v)} />
      </div>

      <small className="settings-note">{s.local}</small>
      <footer className="settings-foot">
        <button type="submit" className="settings-save">
          {s.save}
        </button>
        {saved && <span role="status">{s.saved}</span>}
      </footer>
    </form>
  )
}

function Security() {
  const { t } = useLanguage()
  const s = t.settings
  const x = s.security
  const profile = useProfile()
  const [editing, setEditing] = useState(null) // pseudo en cours de modification
  const [deleting, setDeleting] = useState(false)

  // Toutes les données locales du site (clés « mtg-… ») : decks, collection, wishlist, profil, préférences.
  const wipe = () => {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith('mtg-'))
        .forEach((k) => localStorage.removeItem(k))
    } catch {
      /* stockage indisponible */
    }
    location.assign('/')
  }

  const rows = [
    [x.username, '@' + (profile.handle || 'invite'), <button key="u" type="button" className="settings-btn" onClick={() => setEditing(profile.handle || '')}>{x.change}</button>],
    [x.email, profile.email || x.notSet, <button key="e" type="button" className="settings-btn" disabled title={x.onlineOnly}>{x.change}</button>],
    [x.password, '********', <button key="p" type="button" className="settings-btn" disabled title={x.onlineOnly}>{x.change}</button>],
    [x.birth, profile.birth || x.notSet, null],
    [x.delete, x.deleteDesc, <button key="d" type="button" className="settings-btn settings-btn--danger" onClick={() => setDeleting(true)}>{x.delete}</button>],
  ]

  return (
    <div className="settings-security">
      <ul className="settings-rows">
        {rows.map(([label, value, action]) => (
          <li key={label}>
            <div>
              <strong>{label}</strong>
              <span>{value}</span>
            </div>
            {action}
          </li>
        ))}
      </ul>
      <aside className="settings-aside">
        <strong>{x.reminderTitle}</strong>
        <p>{x.reminder}</p>
      </aside>

      {editing !== null && (
        <Dialog title={x.username} onClose={() => setEditing(null)} closeLabel={t.cardModal.close} saveOnDismiss>
          <form
            className="decks-form"
            onSubmit={(e) => {
              e.preventDefault()
              saveProfile({ handle: cleanHandle(editing) })
              setEditing(null)
            }}
          >
            <input type="text" value={editing} onChange={(e) => setEditing(cleanHandle(e.target.value))} autoComplete="off" autoFocus />
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={() => setEditing(null)}>
                {s.cancel}
              </button>
              <button type="submit" className="decks-cta">
                {s.save}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
      {deleting && (
        <Dialog title={x.delete} onClose={() => setDeleting(false)} closeLabel={t.cardModal.close}>
          <div className="decks-form">
            <p>{x.deleteBody}</p>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={() => setDeleting(false)}>
                {s.cancel}
              </button>
              <button type="button" className="settings-btn settings-btn--danger" onClick={wipe}>
                {x.deleteConfirm}
              </button>
            </footer>
          </div>
        </Dialog>
      )}
    </div>
  )
}

function Display() {
  const { t } = useLanguage()
  const s = t.settings.display
  const prefs = usePrefs()
  const pick = (list) => Object.entries(list)
  return (
    <div className="settings-form">
      <h2 className="settings-sub">{s.subtitle}</h2>
      <Choice legend={s.view} value={prefs.view} onChange={(v) => savePrefs({ view: v })} options={pick(t.deckPage.views)} />
      <Choice legend={s.group} value={prefs.group} onChange={(v) => savePrefs({ group: v })} options={pick(s.groups)} />
      <Choice legend={s.sort} value={prefs.sort} onChange={(v) => savePrefs({ sort: v })} options={pick(s.sorts)} />
      <fieldset className="settings-field">
        <legend>{s.extra}</legend>
        <div className="settings-chips">
          {pick(s.extras).map(([k, label]) => (
            <label key={k} className={prefs.extras[k] ? 'is-on' : ''}>
              <input type="checkbox" checked={prefs.extras[k]} onChange={(e) => savePrefs({ extras: { ...prefs.extras, [k]: e.target.checked } })} />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}

// Listes à onglets (abonnés / abonnements, bloqués / ignorés). ponytail: aucun autre utilisateur tant que le site n'est pas en ligne : les listes restent vides.
function Lists({ tabs }) {
  const [tab, setTab] = useState(tabs[0][0])
  return (
    <div className="settings-form">
      <div className="settings-tabs" role="tablist">
        {tabs.map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'is-on' : ''} onClick={() => setTab(k)}>
            {label} (0)
          </button>
        ))}
      </div>
      <p className="settings-note">{tabs.find(([k]) => k === tab)[2]}</p>
    </div>
  )
}

function Connections() {
  const c = useLanguage().t.settings.connections
  return <Lists tabs={[['followers', c.followers, c.noFollowers], ['following', c.following, c.noFollowing]]} />
}

function Blocking() {
  const b = useLanguage().t.settings.blocking
  return <Lists tabs={[['blocked', b.blocked, b.noBlocked], ['muted', b.muted, b.noMuted]]} />
}

const PAGES = { connections: Connections, blocking: Blocking, preferences: Preferences, profile: Profile, security: Security, display: Display }

/** Sous-page de paramètres : fil d'Ariane « Paramètres > … » puis le contenu de la section. */
export default function SettingsPage({ section }) {
  const { t } = useLanguage()
  const Page = PAGES[section]
  if (!Page) return null
  const title = t.settings.cards[section][0]
  return (
    <section className="settings-page">
      <nav className="settings-crumbs" aria-label={t.settings.title}>
        <Link to="/account">
          <ArrowLeft size={14} /> {t.settings.title}
        </Link>
        <ChevronRight size={14} /> <span>{title}</span>
      </nav>
      <h1>{title}</h1>
      <Page />
    </section>
  )
}
