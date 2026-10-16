import { useEffect, useState } from 'react'
import useAutocomplete from '../data/useAutocomplete'
import { ArrowLeft, Check, Copy, Image, Pencil, Plus, Search, Star, TriangleAlert, Undo2 } from 'lucide-react'
import { Link } from '../router/Router'
import Dialog from '../components/Dialog'
import DeckBar from '../components/DeckBar'
import DeckList from '../components/DeckList'
import DeckStats from '../components/DeckStats'
import { DeckHistory, DeckTokens } from '../components/DeckExtras'
import Dropdown from '../components/Dropdown'
import { usePrefs } from '../data/prefs'
import { addOwned } from '../data/collection'
import { addCardToDeck, rebuildDeck, setDeckArt, toggleFavorite, undoDeck, updateDeck, useDecks } from '../data/decks'
import { addWish } from '../data/wishlist'
import { lookupCards } from '../data/scryfall'
import { countCards, loadDeck, parseDecklist, serializeDecklist, EXPORTS } from '../data/decklist'
import { COMMANDER_FORMATS, FORMATS, isLegalIn } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './DecksPage.css'
import './DeckPage.css'

const formatName = (key) => FORMATS.find(([k]) => k === key)?.[1]
const serialize = serializeDecklist

/** Page d'un deck de l'utilisateur : bannière, outils, et decklist rangée par type (visuel ou liste). */
export default function DeckPage({ id }) {
  const { t, locale } = useLanguage()
  const d = t.decks
  const p = t.deckPage
  const prefs = usePrefs()
  const decks = useDecks()
  const deck = decks[id]
  const [view, setView] = useState(prefs.view)
  const [state, setState] = useState({ list: null, error: false })
  const [editingText, setEditingText] = useState(false)
  const [description, setDescription] = useState(null) // null = pas en cours d'édition
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pending, setPending] = useState(null) // format choisi mais pas enregistré (cartes non légales)
  const [refused, setRefused] = useState(null) // dernier enregistrement refusé : { format, names }
  const [bulkError, setBulkError] = useState(null)
  const [addMore, setAddMore] = useState(null) // { card, side, n } : « Ajouter plusieurs… »
  const [toDeck, setToDeck] = useState(null) // carte à ajouter à un autre deck
  const [toast, setToast] = useState('')
  const suggestions = useAutocomplete(query)
  const text = deck?.text ?? ''
  const format = pending ?? deck?.format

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

  const flash = (message) => {
    setToast(message)
    setTimeout(() => setToast(''), 2600)
  }
  // Annuler la dernière modification (bouton, historique ou Ctrl+Z hors champ de saisie).
  const undo = async () => {
    if (!deck?.history?.length || busy) return
    setBusy(true)
    try {
      await undoDeck(deck.id)
      setPending(null)
      setRefused(null)
      flash(p.undone)
    } finally {
      setBusy(false)
    }
  }
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.code === 'KeyZ' && !e.target.closest('input, textarea, dialog')) {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (!deck) {
    return (
      <section className="articles-page">
        <Link to="/deckbuilding" className="articles-page__back">
          <ArrowLeft size={16} /> {p.back}
        </Link>
        <p className="articles-page__status">{p.notFound}</p>
      </section>
    )
  }

  const fmtName = (key) => formatName(key) || d.casual

  // Nouvelle liste ou nouveau format : couleurs, illustration et nombres recalculés comme à la création.
  // Rien n'est enregistré tant qu'une carte n'est pas légale dans le format (voir trySaveDeck).
  const rebuild = async (nextText, nextFormat = format, extra) => {
    setBusy(true)
    try {
      const res = await rebuildDeck(deck, nextText, nextFormat, extra)
      if (res.saved) {
        setPending(null)
        setRefused(null)
      }
      return res
    } finally {
      setBusy(false)
    }
  }
  // Changement de format : la liste s'affiche aussitôt avec la légalité du nouveau format ; enregistré seulement si tout est légal.
  const changeFormat = async (next) => {
    setRefused(null)
    if (next === deck.format) return setPending(null)
    setPending(next)
    await rebuild(text, next)
  }
  const cancelChange = () => {
    setPending(null)
    setRefused(null)
  }
  const addCard = async (e) => {
    e.preventDefault()
    const name = query.trim()
    if (!name) return
    const [main = [], side = []] = parseDecklist(text)
    const existing = main.find((c) => c.name.toLowerCase() === name.toLowerCase())
    const nextMain = existing ? main.map((c) => (c === existing ? { ...c, qty: c.qty + 1 } : c)) : [...main, { qty: 1, name }]
    setQuery('')
    const res = await rebuild(serialize(nextMain, side))
    if (!res.saved) setRefused({ format, names: res.illegal })
  }
  // Modifie la liste (cartes du deck principal et de la réserve) puis l'enregistre ; refusé si une carte n'est pas légale.
  const edit = async (change) => {
    const [main = [], side = []] = parseDecklist(text)
    const res = await rebuild(serialize(...change(main.map((c) => ({ ...c })), side.map((c) => ({ ...c })))))
    if (!res.saved) setRefused({ format, names: res.illegal })
  }
  const tweak = (cards, name, delta) => {
    const c = cards.find((x) => x.name === name)
    if (c) c.qty += delta
    else if (delta > 0) cards.push({ qty: delta, name })
    return cards.filter((x) => x.qty > 0)
  }
  // Actions du menu contextuel d'une carte (voir DeckList).
  const onAction = async (action, card, side, n = 1) => {
    const { name } = card
    const on = (delta) => edit((m, s) => (side ? [m, tweak(s, name, delta)] : [tweak(m, name, delta), s]))
    if (action === 'add') return on(n)
    if (action === 'remove') return on(-1)
    if (action === 'removeAll') return on(-card.qty)
    if (action === 'move') return edit((m, s) => (side ? [tweak(m, name, card.qty), tweak(s, name, -card.qty)] : [tweak(m, name, -card.qty), tweak(s, name, card.qty)]))
    // Commandant : défini (ou retiré) sur la carte, les couleurs et l'illustration du deck suivent.
    if (action === 'commander') {
      const res = await rebuild(text, format, { commander: deck.commander === name ? '' : name })
      return res.saved || setRefused({ format, names: res.illegal })
    }
    if (action === 'more') return setAddMore({ card, side, n: 2 })
    if (action === 'toDeck') return setToDeck(card)
    // Collection / wishlist : on demande d'abord le nombre d'exemplaires.
    if (action === 'collection' || action === 'wish') return setAddMore({ card, side, n: 1, kind: action })
  }
  // Ajoute n exemplaires à la collection ou à la wishlist (la fiche Scryfall complète de cette édition est nécessaire).
  const addTo = async (kind, card, n) => {
    const full = card.id && (await lookupCards([{ id: card.id }])).get(card.id)
    if (!full) return
    if (kind === 'collection') {
      addOwned(full, { qty: n, condition: 'NM', lang: 'en', finish: full.finishes?.[0] || 'nonfoil', paid: null, place: 'paper', notes: '', alter: false, playtest: false, folder: '' })
      flash(p.menu.done(card.name, p.menu.inCollection))
    } else {
      addWish(full, n)
      flash(p.menu.done(card.name, p.menu.inWish))
    }
  }
  const sendToDeck = async (target) => {
    const card = toDeck
    setToDeck(null)
    const res = await addCardToDeck(target.id, card.name)
    flash(res.saved ? p.menu.done(card.name, `« ${target.name} »`) : p.refused(fmtName(target.format), res.illegal.join(', ')))
  }
  // Retire du deck toutes les cartes non légales dans le format, puis enregistre.
  const removeIllegal = async () => {
    const bad = new Set(illegalNames)
    const [main = [], side = []] = parseDecklist(text)
    const res = await rebuild(serialize(main.filter((c) => !bad.has(c.name)), side.filter((c) => !bad.has(c.name))))
    if (!res.saved) setRefused({ format, names: res.illegal })
  }
  const copy = async (mode) => {
    // Liste pas encore chargée : texte tel que saisi.
    const { list } = state
    await navigator.clipboard.writeText(list ? EXPORTS[mode](list.main, list.side) : text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  const list = text.trim() ? state.list : null
  // Cartes de la liste non légales dans le format affiché (le format choisi, même s'il n'est pas encore enregistré).
  const illegalNames = list ? [...new Set([...list.main, ...list.side].filter((c) => !isLegalIn(c.legal, format)).map((c) => c.name))] : []
  const artChoices = [...new Set([deck.commander, ...(deck.mainNames || []), ...(deck.sideNames || [])].filter(Boolean))].sort((a, b) => a.localeCompare(b))
  const updated = new Date(deck.updated).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="deck-page">
      <header className="deck-banner" style={deck.art ? { '--deck-art': `url(${deck.art})` } : undefined}>
        <div className="deck-banner__inner">
          <Link to="/deckbuilding" className="deck-banner__back">
            <ArrowLeft size={16} /> {p.back}
          </Link>
          <h1>{deck.name}</h1>
          <div className="deck-banner__tags">
            <Dropdown
              className={`deck-banner__format${pending ? ' is-pending' : ''}`}
              label={p.changeFormat}
              value={format}
              disabled={busy}
              onChange={changeFormat}
              options={[...FORMATS.map(([k, label]) => ({ value: k, label })), { value: 'casual', label: d.casual }]}
            />
            {deck.bracket && COMMANDER_FORMATS.includes(format) && <span>{d.bracketShort(deck.bracket)}</span>}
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
              <Dropdown
                className="deck-banner__art-pick"
                label={p.changeArt}
                value={deck.artCard || ''}
                onChange={(name) => setDeckArt(deck.id, name)}
                options={artChoices.map((n) => ({ value: n, label: n }))}
                up
                align="end"
              >
                <Image size={16} /> <em>{deck.artCard || p.changeArt}</em>
              </Dropdown>
            )}
          </div>
        </div>
      </header>

      <DeckBar deck={deck} list={list} format={format} illegalCount={illegalNames.length} />

      <div className="deck-page__body">
        <div className="deck-toolbar">
          <div className="deck-toolbar__actions">
            <div className="deck-toolbar__view">
              <span>{p.view}</span>
              <Dropdown label={p.view} value={view} onChange={setView} options={Object.entries(p.views).map(([value, label]) => ({ value, label }))} />
            </div>
            <button type="button" className="decks-new" onClick={undo} disabled={busy || !deck.history?.length} title={p.undoTitle}>
              <Undo2 size={16} /> {p.undo}
            </button>
            <button type="button" className="decks-new" onClick={() => setEditingText(true)}>
              <Pencil size={16} /> {p.bulkEdit}
            </button>
            {text.trim() && (
              <Dropdown className="deck-toolbar__copy" label={p.copy} value="" onChange={copy} options={Object.entries(p.copyAs).map(([value, label]) => ({ value, label }))}>
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? p.copied : p.copy}
              </Dropdown>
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

        {(illegalNames.length > 0 || refused) && (
          <div className="deck-notice" role="alert">
            <TriangleAlert size={20} />
            <p>
              {refused
                ? p.refused(fmtName(refused.format), refused.names.join(', '))
                : pending
                  ? p.pendingNotice(fmtName(format), illegalNames.length)
                  : p.illegalNotice(fmtName(format), illegalNames.length)}
            </p>
            <div className="deck-notice__actions">
              {illegalNames.length > 0 && (
                <button type="button" className="decks-cta" onClick={removeIllegal} disabled={busy}>
                  {p.removeIllegal}
                </button>
              )}
              {(pending || refused) && (
                <button type="button" className="decks-ghost" onClick={cancelChange}>
                  {pending ? p.cancelChange : t.cardModal.close}
                </button>
              )}
            </div>
          </div>
        )}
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
          <>
            <DeckList list={list} view={view} format={format} commander={COMMANDER_FORMATS.includes(format) ? deck.commander : ''} onAction={onAction} />
            <DeckTokens list={list} />
            <DeckHistory deck={deck} onUndo={undo} busy={busy} />
            <DeckStats list={list} />
          </>
        )}
      </div>

      {addMore && (
        <Dialog title={(addMore.kind === 'collection' ? p.menu.toCollection : addMore.kind === 'wish' ? p.menu.toWish : p.menu.addMore).replace('…', '')} onClose={() => setAddMore(null)} closeLabel={t.cardModal.close}>
          <form
            className="decks-form"
            onSubmit={(e) => {
              e.preventDefault()
              const n = Math.max(1, Math.floor(Number(e.currentTarget.elements.n.value)) || 1)
              e.currentTarget.closest('dialog')?.close()
              if (addMore.kind) addTo(addMore.kind, addMore.card, n)
              else onAction('add', addMore.card, addMore.side, n)
            }}
          >
            <label>
              <span>
                {addMore.card.name} · {p.menu.copies}
              </span>
              <input name="n" type="number" min="1" step="1" defaultValue={addMore.n} autoFocus onFocus={(e) => e.target.select()} />
            </label>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={(e) => e.currentTarget.closest('dialog')?.close()}>
                {d.cancel}
              </button>
              <button type="submit" className="decks-cta">
                {p.menu.add}
              </button>
            </footer>
          </form>
        </Dialog>
      )}

      {toDeck && (
        <Dialog title={p.menu.toDeck.replace('…', '')} onClose={() => setToDeck(null)} closeLabel={t.cardModal.close}>
          <div className="decks-form">
            <p className="deck-pick__hint">{Object.values(decks).some((x) => x.id !== deck.id) ? p.menu.pickDeck : p.menu.noOtherDeck}</p>
            <ul className="deck-pick">
              {Object.values(decks)
                .filter((x) => x.id !== deck.id)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((x) => (
                  <li key={x.id}>
                    <button type="button" onClick={(e) => (e.currentTarget.closest('dialog')?.close(), sendToDeck(x))}>
                      <strong>{x.name}</strong>
                      <small>{fmtName(x.format)}</small>
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        </Dialog>
      )}

      {toast && (
        <p className="deck-toast" role="status">
          {toast}
        </p>
      )}

      {editingText && (
        <Dialog title={p.bulkEdit} onClose={() => (setEditingText(false), setBulkError(null))} closeLabel={t.cardModal.close} saveOnDismiss>
          <form
            className="decks-form"
            onSubmit={async (e) => {
              e.preventDefault()
              const form = e.currentTarget
              const res = await rebuild(form.elements.list.value)
              if (res.saved) form.closest('dialog')?.close()
              else setBulkError(p.refused(fmtName(format), res.illegal.join(', ')))
            }}
          >
            <textarea name="list" defaultValue={text} onChange={() => bulkError && setBulkError(null)} rows={16} placeholder={d.listPlaceholder} aria-label={d.fields.list} autoFocus />
            {bulkError && (
              <p className="decks-error" role="alert">
                {bulkError}
              </p>
            )}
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
