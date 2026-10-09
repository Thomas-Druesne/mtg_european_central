import { useEffect, useState } from 'react'
import { ArrowLeft, Check, Copy, Image, LayoutGrid, List, Pencil, Plus, Search, Star } from 'lucide-react'
import { Link } from '../router/Router'
import Dialog from '../components/Dialog'
import DeckList from '../components/DeckList'
import { buildDeck, saveDeck, setDeckArt, toggleFavorite, updateDeck, useDecks } from '../data/decks'
import { countCards, loadDeck, parseDecklist } from '../data/decklist'
import { FORMATS } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './DecksPage.css'
import './DeckPage.css'

const formatName = (key) => FORMATS.find(([k]) => k === key)?.[1]
// Liste texte à partir du deck principal et de la réserve.
const serialize = (main, side) => [...main.map((c) => `${c.qty} ${c.name}`), ...(side.length ? ['', 'Sideboard', ...side.map((c) => `${c.qty} ${c.name}`)] : [])].join('\n')

// Noms de cartes Scryfall pendant la frappe, pour la recherche d'ajout.
function useAutocomplete(query) {
  const [names, setNames] = useState([])
  const q = query.trim()
  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const timer = setTimeout(() => {
      fetch(`https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(q)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : { data: [] }))
        .then((r) => setNames(r.data))
        .catch(() => {})
    }, 250)
    return () => (clearTimeout(timer), ctrl.abort())
  }, [q])
  return q.length < 2 ? [] : names
}

/** Page d'un deck de l'utilisateur : bannière, outils, et decklist rangée par type (visuel ou liste). */
export default function DeckPage({ id }) {
  const { t, locale } = useLanguage()
  const d = t.decks
  const p = t.deckPage
  const deck = useDecks()[id]
  const [view, setView] = useState('visual')
  const [state, setState] = useState({ list: null, error: false })
  const [editingText, setEditingText] = useState(false)
  const [description, setDescription] = useState(null) // null = pas en cours d'édition
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const suggestions = useAutocomplete(query)
  const text = deck?.text ?? ''

  // Decklist typée (Scryfall), rechargée à chaque changement de liste.
  useEffect(() => {
    if (!text.trim()) return
    let live = true
    loadDeck({ text }).then(
      (list) => live && setState({ list, error: false }),
      () => live && setState({ list: null, error: true }),
    )
    return () => {
      live = false
    }
  }, [text])

  if (!deck) {
    return (
      <section className="articles-page">
        <Link to="/decks" className="articles-page__back">
          <ArrowLeft size={16} /> {p.back}
        </Link>
        <p className="articles-page__status">{p.notFound}</p>
      </section>
    )
  }

  // Nouvelle liste : couleurs, illustration et nombres recalculés comme à la création.
  const rebuild = async (nextText) => {
    setBusy(true)
    try {
      const { deck: next } = await buildDeck({ ...deck, folder: deck.folder || '', visibility: deck.visibility || 'public', text: nextText }, deck)
      saveDeck(next)
    } finally {
      setBusy(false)
    }
  }
  const addCard = async (e) => {
    e.preventDefault()
    const name = query.trim()
    if (!name) return
    const [main = [], side = []] = parseDecklist(text)
    const existing = main.find((c) => c.name.toLowerCase() === name.toLowerCase())
    const nextMain = existing ? main.map((c) => (c === existing ? { ...c, qty: c.qty + 1 } : c)) : [...main, { qty: 1, name }]
    setQuery('')
    await rebuild(serialize(nextMain, side))
  }
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const list = text.trim() ? state.list : null
  const artChoices = [...new Set([deck.commander, ...(deck.mainNames || []), ...(deck.sideNames || [])].filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const updated = new Date(deck.updated).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="deck-page">
      <header className="deck-banner" style={deck.art ? { '--deck-art': `url(${deck.art})` } : undefined}>
        <div className="deck-banner__inner">
          <Link to="/decks" className="deck-banner__back">
            <ArrowLeft size={16} /> {p.back}
          </Link>
          <h1>{deck.name}</h1>
          <div className="deck-banner__tags">
            <span>{formatName(deck.format) || d.casual}</span>
            {deck.bracket && <span>{d.bracketShort(deck.bracket)}</span>}
            {deck.commander && <span className="deck-banner__commander">{deck.commander}</span>}
            {deck.colors.map((c) => (
              <img key={c} src={`https://svgs.scryfall.io/card-symbols/${c}.svg`} alt={c} />
            ))}
          </div>

          {description === null ? (
            <button type="button" className="deck-banner__desc" onClick={() => setDescription(deck.description || '')}>
              {deck.description || <em>{p.addDescription}</em>} <Pencil size={14} />
            </button>
          ) : (
            <form
              className="deck-banner__desc-form"
              onSubmit={(e) => {
                e.preventDefault()
                updateDeck(deck.id, { description: description.trim() })
                setDescription(null)
              }}
            >
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={500} placeholder={p.descriptionPlaceholder} autoFocus />
              <span>
                <button type="button" className="decks-ghost" onClick={() => setDescription(null)}>
                  {d.cancel}
                </button>
                <button type="submit" className="decks-cta">
                  {d.save}
                </button>
              </span>
            </form>
          )}

          <div className="deck-banner__meta">
            <span>
              <strong>{deck.count}</strong> {d.cards}
              {deck.sideCount > 0 && ` + ${deck.sideCount}`}
            </span>
            <button type="button" className={deck.favorite ? 'is-fav' : ''} onClick={() => toggleFavorite(deck.id)} aria-pressed={!!deck.favorite} title={d.favorite}>
              <Star size={18} fill={deck.favorite ? 'currentColor' : 'none'} /> {d.favorite}
            </button>
            <span>{p.updated(updated)}</span>
            {artChoices.length > 0 && (
              <label className="deck-banner__art-pick">
                <Image size={16} />
                <select value={deck.artCard || ''} onChange={(e) => setDeckArt(deck.id, e.target.value)} aria-label={p.changeArt}>
                  <option value="" disabled>
                    {p.changeArt}
                  </option>
                  {artChoices.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
        </div>
      </header>

      <div className="deck-page__body">
        <div className="deck-toolbar">
          <div className="deck-toolbar__actions">
            <div className="deck-toolbar__views" role="group">
              {[
                ['visual', LayoutGrid, p.visual],
                ['list', List, p.list],
              ].map(([v, Icon, label]) => (
                <button key={v} type="button" className={view === v ? 'is-on' : ''} onClick={() => setView(v)} aria-pressed={view === v}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>
            <button type="button" className="decks-new" onClick={() => setEditingText(true)}>
              <Pencil size={16} /> {p.bulkEdit}
            </button>
            {text.trim() && (
              <button type="button" className="decks-new" onClick={copy}>
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? p.copied : p.copy}
              </button>
            )}
          </div>
          <form className="deck-toolbar__add" onSubmit={addCard}>
            <label className="collection-search decks-search">
              <Search size={16} />
              <input type="search" list="deck-add-suggestions" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={p.addCard} disabled={busy} />
            </label>
            <datalist id="deck-add-suggestions">
              {suggestions.map((n) => (
                <option key={n} value={n} />
              ))}
            </datalist>
            <button type="submit" className="decks-cta" disabled={busy || !query.trim()} aria-label={p.add}>
              <Plus size={18} />
            </button>
          </form>
        </div>

        {list && (
          <p className="deck-modal__total">
            {t.deck.main} · {t.deck.cards(countCards(list.main))}
            {list.side.length > 0 && ` — ${t.deck.sideboard} · ${t.deck.cards(countCards(list.side))}`}
          </p>
        )}
        {!text.trim() ? (
          <p className="articles-page__status">{p.empty}</p>
        ) : state.error ? (
          <p className="articles-page__status">{t.deck.error}</p>
        ) : !list ? (
          <p className="articles-page__status">{t.deck.loading}</p>
        ) : (
          <DeckList list={list} view={view} />
        )}
      </div>

      {editingText && (
        <Dialog title={p.bulkEdit} onClose={() => setEditingText(false)} closeLabel={t.cardModal.close}>
          <form
            className="decks-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget
              await rebuild(form.elements.list.value)
              form.closest('dialog')?.close()
            }}
          >
            <textarea name="list" defaultValue={text} rows={16} placeholder={d.listPlaceholder} aria-label={d.fields.list} autoFocus />
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={(e) => e.currentTarget.closest('dialog')?.close()}>
                {d.cancel}
              </button>
              <button type="submit" className="decks-cta" disabled={busy}>
                {busy ? d.saving : d.save}
              </button>
            </footer>
          </form>
        </Dialog>
      )}
    </section>
  )
}
