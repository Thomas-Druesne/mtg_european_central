import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Minus, Plus, X } from 'lucide-react'
import CardMenu from '../components/CardMenu'
import Dropdown from '../components/Dropdown'
import { loadDeck } from '../data/decklist'
import { useDecks } from '../data/decks'
import { COMMANDER_FORMATS } from '../data/formats'
import {
  addToBattlefield, arrange, clearTokens, clone, draw, makeToken, move, mulligan, newGame, nextTurn,
  returnZone, shuffleLibrary, sortHand, untapAll, update,
} from '../data/goldfish'
import { lookupCards } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './GoldfishPage.css'

const ZOOMS = [0.7, 0.85, 1, 1.15, 1.3]
const SLEEVES = ['orange', 'blue', 'green', 'purple', 'red', 'black']
const COUNTERS = ['poison', 'energy', 'experience', 'storm', 'tax']
const COMMON_TOKENS = ['Treasure', 'Clue', 'Food', 'Blood', 'Soldier', 'Zombie', 'Spirit', 'Goblin', 'Thopter']
const tokenLabel = (c) => (c.power != null ? `${c.name} ${c.power}/${c.toughness}` : c.name)
const imageOf = (c) => c.image_uris?.normal || c.card_faces?.[0]?.image_uris?.normal || null

// Jeton courant par son nom, tiré de Scryfall (repli : jeton sans image si la recherche échoue).
async function findToken(name) {
  try {
    const res = await fetch(`https://api.scryfall.com/cards/search?q=${encodeURIComponent(`t:token !"${name}"`)}&unique=cards`)
    const card = (await res.json()).data?.find((c) => imageOf(c))
    if (card) return { name: card.name, image: imageOf(card), power: card.power ?? null, toughness: card.toughness ?? null }
  } catch {
    /* hors ligne */
  }
  return { name }
}

// Appui long (tactile) : même menu que le clic droit. `fired` empêche le clic qui suit de jouer la carte.
const press = { timer: null, fired: false }
const pressStart = (e, open) => {
  press.fired = false
  if (e.pointerType !== 'touch') return
  const { clientX: x, clientY: y } = e
  clearTimeout(press.timer)
  press.timer = setTimeout(() => {
    press.fired = true
    open(x, y)
  }, 500)
}
const pressEnd = () => clearTimeout(press.timer)

/** Face d'une carte : image, dos (protège-cartes) si retournée, ou tuile de jeton sans image. */
function Face({ card }) {
  if (card.faceDown || (!card.image && !card.token)) return <div className="gf-card gf-card--back" />
  if (!card.image) {
    return (
      <div className="gf-card gf-card--token">
        <strong>{card.name}</strong>
        {card.power != null && (
          <span>
            {card.power}/{card.toughness}
          </span>
        )}
      </div>
    )
  }
  return <img className="gf-card" src={card.image} alt={card.name} draggable="false" />
}

/** Choix du deck à tester : un des decks de l'utilisateur ou une decklist collée. */
function Pick({ onStart }) {
  const { t } = useLanguage()
  const p = t.goldfish.pick
  const store = useDecks()
  const decks = useMemo(() => Object.values(store).sort((a, b) => (b.updated || '').localeCompare(a.updated || '')), [store])
  const [choice, setChoice] = useState(decks[0]?.id || '')
  const [text, setText] = useState('')
  const [state, setState] = useState('idle') // idle | loading | error

  const start = async () => {
    const deck = decks.find((d) => d.id === choice)
    const source = text.trim() ? { text, title: '', commander: '' } : deck && { text: deck.text, title: deck.name, commander: COMMANDER_FORMATS.includes(deck.format) ? deck.commander || '' : '' }
    if (!source) return
    setState('loading')
    try {
      const list = await loadDeck({ text: source.text })
      let main = list.main
      // Commandant renseigné mais absent de la liste : on va le chercher pour qu'il démarre en zone de commandement.
      if (source.commander && !main.some((c) => c.name === source.commander)) {
        const found = [...(await lookupCards([source.commander])).values()].find((c) => c.name === source.commander)
        if (found) main = [...main, { qty: 1, name: found.name, image: imageOf(found), cmc: found.cmc, id: found.id, tokens: [] }]
      }
      onStart({ list: { ...list, main }, commander: source.commander, title: source.title })
    } catch {
      setState('error')
    }
  }

  return (
    <section className="articles-page">
      <header className="articles-page__header">
        <h1>{t.nav.goldfishing}</h1>
        <p>{t.goldfish.subtitle}</p>
      </header>
      <div className="gf-pick">
        {decks.length ? (
          <div className="gf-pick__field">
            <span>{p.deck}</span>
            <Dropdown label={p.deck} value={choice} onChange={setChoice} options={decks.map((d) => ({ value: d.id, label: d.name }))} />
          </div>
        ) : (
          <p className="gf-pick__none">{p.none}</p>
        )}
        <label className="gf-pick__field">
          <span>{p.paste}</span>
          <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} placeholder={p.placeholder} />
        </label>
        <button type="button" className="gf-pick__start" onClick={start} disabled={state === 'loading' || (!text.trim() && !choice)}>
          {state === 'loading' ? p.loading : p.start}
        </button>
        {state === 'error' && <p className="gf-pick__error">{p.error}</p>}
      </div>
    </section>
  )
}

/** Carte du champ de bataille : glisser = déplacer, clic = engager, clic droit / appui long = menu. */
function FieldCard({ card, field, onMove, onTap, onMenu, onFront }) {
  const start = useRef(null)
  const down = (e) => {
    if (e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    start.current = { x: e.clientX, y: e.clientY, cx: card.x, cy: card.y, moved: false }
    pressStart(e, onMenu)
  }
  const moveTo = (e) => {
    const s = start.current
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (!s.moved && Math.hypot(dx, dy) < 6) return
    if (!s.moved) onFront(card.uid)
    s.moved = true
    pressEnd()
    const r = field.current.getBoundingClientRect()
    onMove(card.uid, Math.min(0.96, Math.max(0, s.cx + dx / r.width)), Math.min(0.9, Math.max(0, s.cy + dy / r.height)))
  }
  const up = () => {
    pressEnd()
    const s = start.current
    start.current = null
    if (s && !s.moved && !press.fired) onTap(card.uid)
  }
  return (
    <div
      className={`gf-field-card${card.tapped ? ' is-tapped' : ''}`}
      style={{ left: `${card.x * 100}%`, top: `${card.y * 100}%`, zIndex: card.z }}
      onPointerDown={down}
      onPointerMove={moveTo}
      onPointerUp={up}
      onPointerCancel={up}
      onContextMenu={(e) => (e.preventDefault(), onMenu(e.clientX, e.clientY))}
    >
      <Face card={card} />
      {card.marks > 0 && <span className="gf-card__marks">{card.marks}</span>}
    </div>
  )
}

/** Cartes d'une zone (bibliothèque, cimetière, exil, commandement) dans un panneau ; clic sur une carte = menu. */
function ZoneView({ title, cards, onCard, onClose }) {
  const { t } = useLanguage()
  const g = t.goldfish
  return (
    <div className="gf-zone" role="dialog" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="gf-zone__box">
        <header>
          <h2>
            {title} <small>{g.misc.cards(cards.length)}</small>
          </h2>
          <button type="button" onClick={onClose} aria-label={g.misc.close}>
            <X size={20} />
          </button>
        </header>
        {!cards.length && <p className="gf-zone__empty">{g.misc.empty}</p>}
        <ul>
          {cards.map((c) => (
            <li key={c.uid}>
              <button type="button" onClick={(e) => onCard(c, e.clientX, e.clientY)} onContextMenu={(e) => (e.preventDefault(), onCard(c, e.clientX, e.clientY))}>
                <Face card={{ ...c, faceDown: false }} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** Partie en cours. */
function Game({ session, onExit }) {
  const { t } = useLanguage()
  const g = t.goldfish
  const [game, setGame] = useState(() => newGame(session.list, session.commander))
  const [zoomIdx, setZoomIdx] = useState(2)
  const [sleeve, setSleeve] = useState('orange')
  const [menu, setMenu] = useState(null) // { uid, zone, x, y }
  const [view, setView] = useState(null) // { zone, limit? }
  const [note, setNote] = useState('')
  const [custom, setCustom] = useState(null) // jeton personnalisé en cours de saisie
  const [deckTokens, setDeckTokens] = useState([])
  const field = useRef(null)
  const zoom = ZOOMS[zoomIdx]

  // Jetons que produisent les cartes du deck.
  useEffect(() => {
    const ids = [...new Set(session.list.main.flatMap((c) => c.tokens || []))]
    if (!ids.length) return
    let live = true
    // Un même jeton existe en plusieurs éditions : on n'en garde qu'un par nom et force/endurance.
    lookupCards(ids.map((id) => ({ id }))).then((found) => {
      const seen = new Set()
      const tokens = ids.map((id) => found.get(id)).filter((c) => c && !seen.has(tokenLabel(c)) && seen.add(tokenLabel(c)))
      if (live) setDeckTokens(tokens)
    })
    return () => {
      live = false
    }
  }, [session])

  const set = (fn) => setGame((s) => fn(s))
  const say = (text) => {
    setNote(text)
    setTimeout(() => setNote(''), 7000)
  }
  const zoneCards = (zone) => game[zone]

  // ---- Actions ----
  const cardAction = (key, uid) =>
    set((s) => {
      if (key === 'tap') return update(s, uid, (c) => ({ tapped: !c.tapped }))
      if (key === 'flip') return update(s, uid, (c) => ({ faceDown: !c.faceDown }))
      if (key === 'plus') return update(s, uid, (c) => ({ marks: c.marks + 1 }))
      if (key === 'minus') return update(s, uid, (c) => ({ marks: Math.max(0, c.marks - 1) }))
      if (key === 'clone') return clone(s, uid)
      return move(s, uid, key.replace('to:', ''))
    })

  const zoneAction = (zone, key) => {
    if (key === 'view') return setView({ zone })
    set((s) => {
      switch (key) {
        case 'shuffle':
          return shuffleLibrary(s)
        case 'draw':
          return draw(s, 1)
        case 'mill':
          return s.library[0] ? move(s, s.library[0].uid, 'graveyard') : s
        case 'exileTop':
          return s.library[0] ? move(s, s.library[0].uid, 'exile') : s
        case 'discardAll':
          return s.hand.reduce((acc, c) => move(acc, c.uid, 'graveyard'), s)
        case 'returnAll':
          return returnZone(s, zone)
        case 'sortName':
          return { ...s, hand: [...s.hand].sort((a, b) => a.name.localeCompare(b.name)) }
        case 'arrange':
          return arrange(s)
        case 'untapAll':
          return untapAll(s)
        case 'clearTokens':
          return clearTokens(s)
        default:
          return s
      }
    })
  }

  const playerAction = (key) => {
    if (key === 'mulligan') {
      say(g.misc.mulliganNote(game.mulligans + 1))
      return set((s) => mulligan(s))
    }
    if (key === 'scry') return setView({ zone: 'library', limit: 1 })
    if (key === 'resetLife') return set((s) => ({ ...s, life: 20 }))
    return zoneAction('library', key)
  }

  const restart = () => {
    setGame(newGame(session.list, session.commander))
    setNote('')
    setView(null)
  }

  const addToken = async (value) => {
    if (value === 'custom') return setCustom({ name: '', pt: '' })
    let token
    if (value.startsWith('deck:')) {
      const c = deckTokens.find((x) => x.id === value.slice(5))
      token = c && { name: c.name, image: imageOf(c), power: c.power ?? null, toughness: c.toughness ?? null }
    } else token = await findToken(value.slice(7))
    if (token) set((s) => addToBattlefield(s, makeToken(token)))
  }
  const submitCustom = (e) => {
    e.preventDefault()
    const [power, toughness] = custom.pt.split('/').map((x) => x.trim())
    set((s) => addToBattlefield(s, makeToken({ name: custom.name.trim() || 'Token', power: power || null, toughness: toughness || null })))
    setCustom(null)
  }

  const setCounter = (key, delta) => set((s) => ({ ...s, counters: { ...s.counters, [key]: (s.counters[key] || 0) + delta } }))
  const toggleCounter = (key) =>
    set((s) => {
      const counters = { ...s.counters }
      if (key in counters) delete counters[key]
      else counters[key] = 0
      return { ...s, counters }
    })

  // ---- Menus ----
  const openMenu = (zone, card) => (x, y) => setMenu({ uid: card.uid, zone, card, x, y })
  const items = ({ zone, card }) => {
    const k = g.card
    const out = []
    if (zone === 'hand') out.push({ key: 'to:battlefield', label: k.play })
    if (zone === 'battlefield') out.push({ key: 'tap', label: card.tapped ? k.untap : k.tap }, { key: 'flip', label: k.flip }, { key: 'plus', label: k.plus }, { key: 'minus', label: k.minus }, { key: 'clone', label: k.clone })
    out.push('sep')
    const dests = [['hand', k.toHand], ['battlefield', k.toBattlefield], ['graveyard', k.toGraveyard], ['exile', k.toExile], ['library-top', k.toTop], ['library-bottom', k.toBottom]]
    for (const [dest, label] of dests) if (dest !== zone && !(zone === 'hand' && dest === 'battlefield')) out.push({ key: `to:${dest}`, label })
    return out
  }

  const opts = (obj) => Object.entries(obj).map(([value, label]) => ({ value, label }))
  const zoneOpts = (keys) => keys.map((key) => ({ value: key, label: g.zoneMenu[key] }))
  const viewing = view && { title: view.zone === 'library' && view.limit ? g.misc.libraryTop(view.limit) : g.zones[view.zone], cards: view.limit ? zoneCards(view.zone).slice(0, view.limit) : zoneCards(view.zone) }
  const last = (zone) => game[zone].at(-1)

  const zoneBox = (zone, keys, onClick) => (
    <div className={`gf-pile gf-pile--${zone}`} key={zone}>
      <Dropdown className="gf-pile__menu" label={g.zones[zone]} value="" onChange={(k) => zoneAction(zone, k)} options={zoneOpts(keys)} up align="end">
        {g.zones[zone]} ({game[zone].length})
      </Dropdown>
      <button type="button" className="gf-pile__box" onClick={onClick} aria-label={g.zones[zone]}>
        {zone === 'library' ? game.library.length > 0 && <div className="gf-card gf-card--back" /> : last(zone) && <Face card={{ ...last(zone), faceDown: false }} />}
      </button>
    </div>
  )

  return (
    <div className="gf" style={{ '--zoom': zoom }} data-sleeve={sleeve}>
      <div className="gf__bar">
        <div className="gf__life" role="group" aria-label={g.bar.life}>
          <button type="button" onClick={() => set((s) => ({ ...s, life: s.life - 1 }))} aria-label="−1">
            <Minus size={18} />
          </button>
          <input type="number" value={game.life} onChange={(e) => set((s) => ({ ...s, life: Math.floor(Number(e.target.value)) || 0 }))} aria-label={g.bar.life} />
          <button type="button" onClick={() => set((s) => ({ ...s, life: s.life + 1 }))} aria-label="+1">
            <Plus size={18} />
          </button>
        </div>
        <Dropdown className="gf__counters" label={g.bar.counters} value="" onChange={toggleCounter} options={COUNTERS.map((key) => ({ value: key, label: `${key in game.counters ? '✓ ' : ''}${g.counters[key]}` }))}>
          {g.bar.counters}
        </Dropdown>
        {Object.entries(game.counters).map(([key, n]) => (
          <span key={key} className="gf__counter">
            {g.counters[key]}
            <button type="button" onClick={() => setCounter(key, -1)} aria-label="−1">
              <Minus size={14} />
            </button>
            <b>{n}</b>
            <button type="button" onClick={() => setCounter(key, 1)} aria-label="+1">
              <Plus size={14} />
            </button>
          </span>
        ))}
        <span className="gf__turn">
          {g.bar.turn} {game.turn}
        </span>
        <span className="gf__spacer" />
        <button type="button" className="gf__zoom" onClick={() => setZoomIdx((i) => (i + 1) % ZOOMS.length)} title={g.bar.zoom}>
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" onClick={() => set((s) => sortHand(s, 1))} title={g.bar.sortUp} aria-label={g.bar.sortUp}>
          <ArrowUpNarrowWide size={20} />
        </button>
        <button type="button" onClick={() => set((s) => sortHand(s, -1))} title={g.bar.sortDown} aria-label={g.bar.sortDown}>
          <ArrowDownWideNarrow size={20} />
        </button>
        <button type="button" className="gf__close" onClick={onExit} title={g.bar.close} aria-label={g.bar.close}>
          <X size={22} />
        </button>
      </div>

      <div className="gf__main">
        <div className="gf__field" ref={field}>
          <Dropdown className="gf__label" label={g.zones.battlefield} value="" onChange={(k) => zoneAction('battlefield', k)} options={zoneOpts(['arrange', 'untapAll', 'clearTokens'])}>
            {g.zones.battlefield}
          </Dropdown>
          {!game.battlefield.length && <p className="gf__hint">{g.misc.hint}</p>}
          {game.battlefield.map((c) => (
            <FieldCard
              key={c.uid}
              card={c}
              field={field}
              onMove={(uid, x, y) => set((s) => update(s, uid, { x, y }))}
              onFront={(uid) => set((s) => ({ ...update(s, uid, { z: s.z }), z: s.z + 1 }))}
              onTap={(uid) => cardAction('tap', uid)}
              onMenu={openMenu('battlefield', c)}
            />
          ))}
          {note && (
            <p className="gf__note" role="status">
              {note}
            </p>
          )}
        </div>

        <div className="gf__side">
          <Dropdown className="gf-btn" label={g.buttons.player} value="" onChange={playerAction} options={opts(g.player)} align="end">
            {g.buttons.player}
          </Dropdown>
          <Dropdown className="gf-btn" label={g.buttons.sleeves} value="" onChange={setSleeve} options={SLEEVES.map((c) => ({ value: c, label: g.sleeves[c] }))} align="end">
            {g.buttons.sleeves}
          </Dropdown>
          <span className="gf__gap" />
          <button type="button" className="gf-btn" onClick={restart}>
            {g.buttons.restart}
          </button>
          <Dropdown
            className="gf-btn"
            label={g.buttons.addToken}
            value=""
            onChange={addToken}
            align="end"
            options={[
              { value: 'custom', label: g.token.custom },
              ...deckTokens.map((c) => ({ value: `deck:${c.id}`, label: tokenLabel(c) })),
              ...COMMON_TOKENS.map((n) => ({ value: `common:${n}`, label: n })),
            ]}
          >
            {g.buttons.addToken}
          </Dropdown>
          <button type="button" className="gf-btn" onClick={() => zoneAction('library', 'shuffle')}>
            {g.buttons.shuffle}
          </button>
          <button type="button" className="gf-btn" onClick={() => setView({ zone: 'library' })}>
            {g.buttons.viewLibrary}
          </button>
          <button type="button" className="gf-btn" onClick={() => zoneAction('library', 'draw')}>
            {g.buttons.draw}
          </button>
          <button type="button" className="gf-btn gf-btn--next" onClick={() => set(nextTurn)}>
            {g.buttons.nextTurn}
          </button>
        </div>
      </div>

      <div className="gf__bottom">
        <div className="gf__hand">
          <Dropdown className="gf__label" label={g.zones.hand} value="" onChange={(k) => zoneAction('hand', k)} options={zoneOpts(['discardAll', 'returnAll', 'sortName'])}>
            {g.zones.hand} ({game.hand.length})
          </Dropdown>
          <ul>
            {game.hand.map((c) => (
              <li key={c.uid}>
                <button
                  type="button"
                  onPointerDown={(e) => pressStart(e, openMenu('hand', c))}
                  onPointerUp={pressEnd}
                  onPointerLeave={pressEnd}
                  onClick={() => (press.fired ? (press.fired = false) : cardAction('to:battlefield', c.uid))}
                  onContextMenu={(e) => (e.preventDefault(), openMenu('hand', c)(e.clientX, e.clientY))}
                >
                  <Face card={{ ...c, faceDown: false }} />
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="gf__piles">
          {game.command.length > 0 && zoneBox('command', ['view'], () => setView({ zone: 'command' }))}
          {zoneBox('library', ['view', 'shuffle', 'draw', 'mill', 'exileTop'], () => zoneAction('library', 'draw'))}
          {zoneBox('graveyard', ['view', 'returnAll'], () => setView({ zone: 'graveyard' }))}
          {zoneBox('exile', ['view', 'returnAll'], () => setView({ zone: 'exile' }))}
        </div>
      </div>

      {viewing && (
        <ZoneView
          title={viewing.title}
          cards={viewing.cards}
          onClose={() => setView(null)}
          onCard={(card, x, y) => openMenu(view.zone, card)(x, y)}
        />
      )}
      {menu && (
        <CardMenu
          x={menu.x}
          y={menu.y}
          items={items(menu)}
          onSelect={(key) => {
            cardAction(key, menu.uid)
            setMenu(null)
          }}
          onClose={() => setMenu(null)}
        />
      )}
      {custom && (
        <div className="gf-zone" onClick={(e) => e.target === e.currentTarget && setCustom(null)}>
          <form className="gf-zone__box gf-zone__box--form" onSubmit={submitCustom}>
            <header>
              <h2>{g.token.custom.replace('…', '')}</h2>
              <button type="button" onClick={() => setCustom(null)} aria-label={g.misc.close}>
                <X size={20} />
              </button>
            </header>
            <input type="text" value={custom.name} onChange={(e) => setCustom({ ...custom, name: e.target.value })} placeholder={g.token.name} autoFocus maxLength={40} />
            <input type="text" value={custom.pt} onChange={(e) => setCustom({ ...custom, pt: e.target.value })} placeholder={g.token.pt} maxLength={9} />
            <button type="submit" className="gf-pick__start">
              {g.token.add}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}

/** Goldfishing : simulateur de partie à la main (champ de bataille, main, bibliothèque, cimetière, exil). */
export default function GoldfishPage() {
  const [session, setSession] = useState(null)
  return session ? <Game key={session.title + session.list.main.length} session={session} onExit={() => setSession(null)} /> : <Pick onStart={setSession} />
}
