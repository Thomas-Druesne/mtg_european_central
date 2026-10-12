import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Undo2 } from 'lucide-react'
import { lookupCards } from '../data/scryfall'
import { FORMATS } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import Collapse from './Collapse'
import './DeckExtras.css'

const tokenCache = new Map()
const imageOf = (c) => c.image_uris?.normal || c.card_faces?.[0]?.image_uris?.normal

// Cartes-jetons Scryfall par id, gardées pour la session (la liste du deck change souvent).
async function loadTokens(ids) {
  const missing = ids.filter((id) => !tokenCache.has(id))
  if (missing.length) {
    const found = await lookupCards(missing.map((id) => ({ id })))
    for (const id of missing) tokenCache.set(id, found.get(id) || null)
  }
  return ids.map((id) => tokenCache.get(id)).filter(Boolean)
}

/** Jetons et emblèmes que produisent les cartes du deck (principal + réserve), mis à jour avec la liste. */
export function DeckTokens({ list }) {
  const { t } = useLanguage()
  const k = t.deckPage.tokens
  const [open, setOpen] = useState(true)
  const [loaded, setLoaded] = useState({ key: '', cards: [] })

  // Jeton → cartes du deck qui le produisent.
  const sources = useMemo(() => {
    const map = new Map()
    for (const c of [...list.main, ...list.side]) for (const id of c.tokens || []) map.set(id, [...new Set([...(map.get(id) || []), c.name])])
    return map
  }, [list])
  const key = [...sources.keys()].sort().join(',')

  useEffect(() => {
    let live = true
    loadTokens(key ? key.split(',') : []).then((cards) => live && setLoaded({ key, cards }))
    return () => {
      live = false
    }
  }, [key])

  const cards = loaded.key === key ? loaded.cards : []
  if (!key) return null
  // Un même jeton (même nom et même illustration) n'est affiché qu'une fois.
  const shown = cards.filter((c, i) => cards.findIndex((o) => o.name === c.name && o.type_line === c.type_line && imageOf(o) === imageOf(c)) === i)

  return (
    <section className="deck-extra">
      <h3>
        {k.title(shown.length)} <span>–</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? k.collapse : k.expand} <ChevronDown size={14} className="collapse__chevron" />
        </button>
      </h3>
      <Collapse open={open}>
        <ul className="deck-tokens">
          {shown.map((c) => (
            <li key={c.id}>
              <img src={imageOf(c)} alt={c.name} loading="lazy" title={k.from((sources.get(c.id) || []).join(', '))} />
            </li>
          ))}
        </ul>
      </Collapse>
    </section>
  )
}

/** Historique des modifications du deck, avec retour en arrière. */
export function DeckHistory({ deck, onUndo, busy }) {
  const { t, locale } = useLanguage()
  const h = t.deckPage.history
  const [open, setOpen] = useState(true)
  const [all, setAll] = useState(false)
  const [now] = useState(Date.now)
  const entries = deck.history || []
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  // Il y a 5 minutes / 3 jours…, dans la plus grande unité atteinte.
  const ago = (ts) => {
    const s = (ts - now) / 1000
    for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit)
    return rtf.format(0, 'second')
  }
  const fmt = (key) => FORMATS.find(([k]) => k === key)?.[1] || t.decks.casual
  // Une ligne par carte modifiée (ou par changement de format), la plus récente en tête.
  const rows = entries.flatMap((e, i) => [
    ...(e.formatTo ? [{ id: `${e.ts}-f`, first: i === 0, ts: e.ts, text: h.format(fmt(e.format), fmt(e.formatTo)) }] : []),
    ...e.changes.map(([delta, name, side], j) => ({ id: `${e.ts}-${j}`, first: i === 0 && !e.formatTo && j === 0, ts: e.ts, delta, text: side ? `${name} (${t.deck.sideboard})` : name })),
  ])
  const visible = all ? rows : rows.slice(0, 10)

  return (
    <section className="deck-extra">
      <h3>
        {h.title} <span>–</span>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? t.deckPage.tokens.collapse : t.deckPage.tokens.expand} <ChevronDown size={14} className="collapse__chevron" />
        </button>
        {entries.length > 0 && (
          <button type="button" className="deck-extra__undo" onClick={onUndo} disabled={busy} title={t.deckPage.undoTitle}>
            <Undo2 size={14} /> {t.deckPage.undo}
          </button>
        )}
      </h3>
      <Collapse open={open}>
        {rows.length ? (
          <>
            <ul className="deck-history">
              {visible.map((r) => (
                <li key={r.id}>
                  {r.delta !== undefined ? <b className={r.delta > 0 ? 'is-plus' : 'is-minus'}>{r.delta > 0 ? `+${r.delta}` : `−${-r.delta}`}</b> : <b className="is-format">≈</b>}
                  <span>{r.text}</span>
                  <time>{ago(r.ts)}</time>
                </li>
              ))}
            </ul>
            {rows.length > 10 && (
              <button type="button" className="deck-extra__more" onClick={() => setAll(!all)}>
                {all ? h.less : h.more(rows.length)}
              </button>
            )}
          </>
        ) : (
          <p className="deck-extra__empty">{h.empty}</p>
        )}
      </Collapse>
    </section>
  )
}
