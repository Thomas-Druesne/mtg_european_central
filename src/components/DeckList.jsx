import { useEffect, useRef, useState } from 'react'
import { Ban } from 'lucide-react'
import CardMenu from './CardMenu'
import CardModal from './CardModal'
import { countCards } from '../data/decklist'
import { groupCards } from '../data/deckGroups'
import { usePrefs } from '../data/prefs'
import { COMMANDER_FORMATS, FORMATS, isLegalIn } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import './CardModal.css'
import './DeckModal.css'

/**
 * Decklist rangée par type (puis la réserve), selon `view` : text, condensed (listes, aperçu au survol), grid, stacks, split (piles par type / par valeur de mana), spoiler (toutes les cartes, sans titres).
 * Clic sur une carte : fenêtre de carte, parcourable dans l'ordre d'affichage.
 * `onAction(action, carte, réserve ?)` (decks modifiables) : active le clic droit et les raccourcis Alt+1 / Alt+2 / Alt+3.
 */
export default function DeckList({ list, view = 'text', format = null, commander = '', onAction }) {
  const { t, lang, locale } = useLanguage()
  const prefs = usePrefs()
  const [preview, setPreview] = useState(null)
  const [open, setOpen] = useState(null)
  const [menu, setMenu] = useState(null) // { card, x, y }
  const hovered = useRef(null)
  const press = useRef(null) // appui long (mobile) en attente
  const longPressed = useRef(false) // le clic qui suit un appui long ne doit pas ouvrir la carte
  const m = t.deckPage.menu
  const inSide = (c) => list.side.includes(c)

  // Raccourcis : sur la carte du menu ouvert, sinon sur la carte survolée.
  useEffect(() => {
    if (!onAction) return
    const keys = { Digit1: 'add', Digit2: 'remove', Digit3: 'move' }
    const onKey = (e) => {
      const action = keys[e.code]
      const card = menu?.card || hovered.current
      if (!e.altKey || !action || !card || e.target.closest('input, textarea, dialog')) return
      e.preventDefault()
      setMenu(null)
      onAction(action, card, inSide(card))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const items = (c) => [
    { key: 'add', label: m.addOne, shortcut: 'Alt+1' },
    { key: 'more', label: m.addMore },
    { key: 'remove', label: m.removeOne, shortcut: 'Alt+2', danger: true },
    { key: 'removeAll', label: m.removeAll, danger: true },
    'sep',
    ...(COMMANDER_FORMATS.includes(format) && !inSide(c) && (c.name === commander || (c.legendary && c.type === 'creature')) ? [{ key: 'commander', label: c.name === commander ? m.unsetCommander : m.setCommander }] : []),
    { key: 'move', label: inSide(c) ? m.toMain : m.toSide, shortcut: 'Alt+3' },
    { key: 'toDeck', label: m.toDeck },
    { key: 'collection', label: m.toCollection },
    { key: 'wish', label: m.toWish },
    { key: 'buy', label: m.buy },
  ]
  // Propriétés communes aux cartes des deux vues : clic droit et survol.
  const menuProps = (c) => ({
    onContextMenu: onAction
      ? (e) => {
          e.preventDefault()
          setPreview(null)
          setMenu({ card: c, x: e.clientX, y: e.clientY })
        }
      : undefined,
    // Appui long (mobile) : même menu que le clic droit.
    onTouchStart: onAction
      ? (e) => {
          const { clientX: x, clientY: y } = e.touches[0]
          clearTimeout(press.current)
          press.current = setTimeout(() => {
            longPressed.current = true
            setPreview(null)
            setMenu({ card: c, x, y })
          }, 500)
        }
      : undefined,
    onTouchMove: () => clearTimeout(press.current),
    onTouchEnd: () => clearTimeout(press.current),
    onTouchCancel: () => clearTimeout(press.current),
    onPointerEnter: () => (hovered.current = c),
    onPointerLeave: () => (hovered.current = null),
  })

  // Titre d'un groupe selon le regroupement choisi dans Compte → Préférences d'affichage.
  const dd = t.settings.display
  const groupTitle = (key) => {
    if (!key) return dd.unknown
    switch (prefs.group) {
      case 'type':
        return t.deck.types[key] || t.deck.types.other
      case 'rarity':
        return dd.rarities[key] || key
      case 'color':
        return dd.colors[key] || key
      case 'identity':
        return key.length > 1 ? key.split('').join('/') : dd.colors[key] || key
      case 'none':
        return ''
      default:
        return key
    }
  }
  const groups = groupCards(list.main, prefs.group, prefs.sort).map((g) => ({ type: g.key || 'unknown', title: groupTitle(g.key), cards: g.cards }))
  if (view === 'split') {
    // Piles par valeur de mana (7 et plus ensemble) ; les terrains forment leur propre pile.
    const rest = list.main.filter((c) => c.type !== 'land')
    groups.length = 0
    for (let n = 0; n <= 7; n++) groups.push({ type: 'cmc' + n, title: n === 7 ? '7+' : String(n), cards: rest.filter((c) => Math.min(c.cmc || 0, 7) === n) })
    groups.push({ type: 'land', title: t.deck.types.land, cards: list.main.filter((c) => c.type === 'land') })
  }
  if (list.side.length) groups.push({ type: 'side', title: t.deck.sideboard, cards: groupCards(list.side, 'none', prefs.sort)[0].cards })
  // Le commandant sort de son type pour former un groupe à part, en tête du deck.
  const cmd = commander && list.main.find((c) => c.name === commander)
  if (cmd) {
    groups.forEach((g) => (g.cards = g.cards.filter((c) => c !== cmd)))
    groups.unshift({ type: 'commander', title: m.commander, cards: [cmd] })
  }
  const shown = groups.filter((g) => g.cards.length)
  const browse = shown.flatMap((g) => g.cards)
  // Carte non légale dans le format du deck : en rouge, avec son statut (bannie, non légale…) au survol.
  const illegal = (c) => Boolean(format) && !isLegalIn(c.legal, format)
  const formatName = FORMATS.find(([k]) => k === format)?.[1] || format
  const why = (c) => (illegal(c) ? `${t.cardModal.status[c.legal[format]] || t.cardModal.status.not_legal} · ${formatName}` : undefined)
  const openCard = (c) => {
    if (longPressed.current) return void (longPressed.current = false)
    setPreview(null)
    setOpen(browse.indexOf(c))
  }

  // Aperçu au survol, placé à droite du curseur (à gauche s'il n'y a pas la place).
  const show = (c) => (e) => c.image && setPreview({ src: c.image, x: e.clientX, y: e.clientY })
  const listItem = (c) => (
    <li key={c.name}>
      <button type="button" className={`deck-card${illegal(c) ? ' is-illegal' : ''}`} title={why(c)} onMouseEnter={show(c)} onMouseMove={show(c)} onMouseLeave={() => setPreview(null)} onClick={() => openCard(c)} {...menuProps(c)}>
        <strong>{c.qty}</strong> {c.name}
        {prefs.extras.set && c.set && <img className="deck-card__set" src={`https://svgs.scryfall.io/sets/${c.set.toLowerCase()}.svg`} alt={c.set} title={c.setName} loading="lazy" />}
        {prefs.extras.mana && c.manaCost && <small>{c.manaCost.replace(/}{/g, ' ').replace(/[{}]/g, '')}</small>}
        {prefs.extras.price && c.eur > 0 && <small>{(c.eur * c.qty).toLocaleString(locale, { style: 'currency', currency: 'EUR' })}</small>}
        {illegal(c) && <Ban size={13} aria-label={why(c)} />}
      </button>
    </li>
  )
  const visualItem = (c, i = 0) => (
    <li key={c.name + i}>
      <button type="button" className={`deck-visual__card${illegal(c) ? ' is-illegal' : ''}`} onClick={() => openCard(c)} title={why(c) ? `${c.name} — ${why(c)}` : c.name} {...menuProps(c)}>
        {illegal(c) && (
          <span className="deck-visual__ban" aria-label={why(c)}>
            <Ban size={16} />
          </span>
        )}
        {c.image ? <img src={c.image} alt={c.name} loading="lazy" /> : <span className="deck-visual__missing">{c.name}</span>}
        {<span className="deck-visual__qty">×{c.qty}</span>}
      </button>
    </li>
  )

  const visual = !['text', 'condensed'].includes(view)
  const stacked = view === 'stacks' || view === 'split'
  // Vue « spoiler » : une image par exemplaire, sans titres de groupe.
  const copies = (c) => Array.from({ length: c.qty }, (_, i) => visualItem({ ...c, qty: 1 }, i))
  // Une zone (deck ou réserve) : le deck principal et la réserve ne sont jamais mélangés, quelle que soit la vue.
  const section = (gs) =>
    view === 'spoiler' ? (
      <>
        {gs[0]?.type === 'side' && <h3 className="deck-side__title">{gs[0].title} <span>{countCards(gs[0].cards)}</span></h3>}
        <ul className="deck-visual deck-spoiler">{gs.flatMap((g) => g.cards).flatMap(copies)}</ul>
      </>
    ) : (
      <div className={`${visual ? 'deck-visual' : 'deck-modal__columns'}${stacked ? ' deck-stacks' : ''}${view === 'condensed' ? ' is-condensed' : ''}`}>
        {gs.map((g) => (
          <section key={g.type} className={`deck-group${g.type === 'side' ? ' deck-group--side' : ''}`}>
            {g.title && (
              <h3>
                {g.title} <span>{countCards(g.cards)}</span>
              </h3>
            )}
            <ul>{g.cards.map(visual ? visualItem : listItem)}</ul>
          </section>
        ))}
      </div>
    )
  return (
    <>
      {section(shown.filter((g) => g.type !== 'side'))}
      {shown.some((g) => g.type === 'side') && <div className="deck-side">{section(shown.filter((g) => g.type === 'side'))}</div>}

      {preview && (
        <img
          src={preview.src}
          alt=""
          className="deck-preview"
          style={{
            left: preview.x + 360 > window.innerWidth ? preview.x - 340 : preview.x + 20,
            top: Math.max(8, Math.min(preview.y - 40, window.innerHeight - 460)),
          }}
        />
      )}
      {menu && (
        <CardMenu
          x={menu.x}
          y={menu.y}
          items={items(menu.card)}
          onSelect={(action) => {
            const { card } = menu
            setMenu(null)
            // Achat : recherche de la carte sur Cardmarket, dans la langue du site (anglais par défaut).
            if (action === 'buy') return window.open(`https://www.cardmarket.com/${['fr', 'de', 'es', 'it'].includes(lang) ? lang : 'en'}/Magic/Products/Search?searchString=${encodeURIComponent(card.name)}`, '_blank', 'noopener')
            onAction(action, card, inSide(card))
          }}
          onClose={() => setMenu(null)}
        />
      )}
      {open !== null && <CardModal cards={browse} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </>
  )
}
