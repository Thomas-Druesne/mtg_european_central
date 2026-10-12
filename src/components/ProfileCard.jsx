import { useEffect, useState } from 'react'
import { BookCopy, Coins, FolderInput, Heart, Pencil, Share2 } from 'lucide-react'
import Dialog from './Dialog'
import { qtyOf, useOwned } from '../data/collection'
import { useDecks } from '../data/decks'
import { COLORS, EMBLEMS, cleanHandle, ensureJoined, saveProfile, useProfile } from '../data/profile'
import { useWishlist, wishCount } from '../data/wishlist'
import { useLanguage } from '../i18n/LanguageContext'
import './ProfileCard.css'

const bannerOf = (color) => (color === 'accent' || !color ? 'var(--accent)' : color)
const symbol = (s) => `https://svgs.scryfall.io/card-symbols/${s}.svg`
const closeDialog = (e) => e.currentTarget.closest('dialog')?.close()

/** Profil pleine largeur : bannière, emblème, nom, pseudo et chiffres de la collection de l'utilisateur. */
export default function ProfileCard() {
  const { t, locale } = useLanguage()
  const p = t.profile
  const profile = useProfile()
  const decks = Object.keys(useDecks()).length
  const owned = Object.values(useOwned())
  const wish = wishCount(useWishlist())
  const [editing, setEditing] = useState(null)
  const [copied, setCopied] = useState(false)

  useEffect(ensureJoined, [])

  const name = profile.name || p.guest
  const handle = profile.handle || 'invite'
  const emblem = profile.emblem || 'R'
  const value = owned.reduce((sum, c) => sum + (c.eur || 0) * qtyOf(c), 0)
  const joined = profile.joined ? new Date(profile.joined).toLocaleDateString(locale, { month: 'long', year: 'numeric' }) : ''
  const stats = [
    [BookCopy, p.decks, decks],
    [FolderInput, p.cards, owned.reduce((n, c) => n + qtyOf(c), 0)],
    [Heart, p.wishlist, wish],
    [Coins, p.value, value.toLocaleString(locale, { style: 'currency', currency: 'EUR' })],
  ]

  const share = async () => {
    try {
      await navigator.clipboard.writeText(location.origin + '/account')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* presse-papiers refusé */
    }
  }
  const submit = (e) => {
    e.preventDefault()
    saveProfile({ name: editing.name.trim(), handle: cleanHandle(editing.handle), color: editing.color, emblem: editing.emblem })
    closeDialog(e)
  }

  return (
    <section className="profile" aria-label={name}>
      <div className="profile__banner" style={{ '--banner': bannerOf(profile.color) }}>
        <div className="profile__actions">
          <button type="button" onClick={() => setEditing({ name: profile.name || '', handle: profile.handle || '', color: profile.color || 'accent', emblem })}>
            <Pencil size={15} /> {p.edit}
          </button>
          <button type="button" onClick={share}>
            <Share2 size={15} /> {copied ? p.copied : p.share}
          </button>
        </div>
      </div>

      <div className="profile__body">
        <span className="profile__avatar" style={{ '--banner': bannerOf(profile.color) }}>
          <img src={symbol(emblem)} alt="" />
        </span>
        <div className="profile__id">
          <h1>{name}</h1>
          <p>@{handle}</p>
          <small>{joined && p.joined(joined)}</small>
        </div>
        <ul className="profile__stats">
          {stats.map(([Icon, label, n]) => (
            <li key={label}>
              <Icon size={18} />
              <strong>{n}</strong>
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>

      {editing && (
        <Dialog title={p.edit} onClose={() => setEditing(null)} closeLabel={t.cardModal.close}>
          <form className="decks-form" onSubmit={submit}>
            <label>
              <span>{p.name}</span>
              <input type="text" value={editing.name} maxLength={30} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus />
            </label>
            <label>
              <span>{p.handle}</span>
              <input type="text" value={editing.handle} onChange={(e) => setEditing({ ...editing, handle: cleanHandle(e.target.value) })} autoComplete="off" />
            </label>
            <fieldset className="profile__pick">
              <legend>{p.banner}</legend>
              {COLORS.map((c) => (
                <label key={c} className={editing.color === c ? 'is-on' : ''} style={{ background: bannerOf(c) }}>
                  <input type="radio" name="color" checked={editing.color === c} onChange={() => setEditing({ ...editing, color: c })} />
                </label>
              ))}
            </fieldset>
            <fieldset className="profile__pick">
              <legend>{p.avatar}</legend>
              {EMBLEMS.map((s) => (
                <label key={s} className={editing.emblem === s ? 'is-on' : ''}>
                  <input type="radio" name="emblem" checked={editing.emblem === s} onChange={() => setEditing({ ...editing, emblem: s })} />
                  <img src={symbol(s)} alt={s} />
                </label>
              ))}
            </fieldset>
            <small className="profile__local">{p.local}</small>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={closeDialog}>
                {p.cancel}
              </button>
              <button type="submit" className="decks-cta">
                {p.save}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
    </section>
  )
}
