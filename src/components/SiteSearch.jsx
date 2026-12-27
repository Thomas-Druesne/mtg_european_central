import { useEffect, useRef, useState } from 'react'
import { Search } from 'lucide-react'
import CardModal from './CardModal'
import { useDecks } from '../data/decks'
import { matchesWords } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import { useRouter } from '../router/Router'

const MAX = 6
const textOf = (value, lang) => (typeof value === 'string' ? value : value?.[lang] || value?.original || '')

let articles
const loadArticles = () => (articles ??= fetch('/data/articles.json').then((r) => r.json()).then((d) => d.articles).catch(() => ((articles = null), [])))

// Noms dans toutes les langues (« foudre » trouve Lightning Bolt).
const searchCards = (q, signal) =>
  fetch(`https://api.scryfall.com/cards/search?unique=cards&order=edhrec&include_multilingual=true&q=${encodeURIComponent(`name:"${q.replace(/"/g, '')}"`)}`, { signal })
    .then((r) => (r.ok ? r.json() : { data: [] }))
    .then((d) => d.data.slice(0, MAX))

/** Recherche de la barre du haut : cartes (Scryfall), decks de l'utilisateur et articles. Entrée ouvre le premier résultat. */
export default function SiteSearch() {
  const { t, lang } = useLanguage()
  const { navigate } = useRouter()
  const decks = useDecks()
  const root = useRef(null)
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [found, setFound] = useState({ q: '', cards: [], articles: [] })
  const [card, setCard] = useState(null)
  const q = query.trim()

  useEffect(() => {
    if (q.length < 2) return
    const ctrl = new AbortController()
    const id = setTimeout(async () => {
      const [cards, news] = await Promise.all([searchCards(q, ctrl.signal).catch(() => []), loadArticles()])
      if (!ctrl.signal.aborted) setFound({ q, cards, articles: news.filter((a) => matchesWords(q, textOf(a.title, lang))).slice(0, MAX) })
    }, 300)
    return () => {
      clearTimeout(id)
      ctrl.abort()
    }
  }, [q, lang])

  useEffect(() => {
    const close = (e) => !root.current?.contains(e.target) && setOpen(false)
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [])

  const pick = (action) => () => {
    setOpen(false)
    action()
  }
  const ready = found.q === q
  const items = [
    ...Object.values(decks).filter((d) => matchesWords(q, d.name)).slice(0, MAX).map((d) => ({ key: d.id, kind: t.nav.decks, label: d.name, go: pick(() => navigate(`/decks/${d.id}`)) })),
    ...(ready ? found.cards : []).map((c) => ({ key: c.id, kind: c.set_name, label: c.printed_name || c.name, go: pick(() => setCard(c)) })),
    ...(ready ? found.articles : []).map((a) => ({ key: a.id || a.link, kind: a.source, label: textOf(a.title, lang), go: pick(() => window.open(a.link, '_blank', 'noopener')) })),
  ]

  return (
    <>
      <form
        ref={root}
        className="topbar__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          items[0]?.go()
        }}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
      >
        <input
          type="search"
          aria-label={t.searchPlaceholder}
          placeholder={t.searchPlaceholder}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
        />
        <Search size={16} />
        {open && q.length >= 2 && (
          <ul className="topbar__results">
            {items.map((r) => (
              <li key={r.key}>
                <button type="button" onClick={r.go}>
                  <strong>{r.label}</strong>
                  <small>{r.kind}</small>
                </button>
              </li>
            ))}
            {!items.length && <li className="topbar__none">{ready ? t.rules.noResult : t.collection.add.searching}</li>}
          </ul>
        )}
      </form>
      {card && <CardModal cards={[card]} index={0} onChange={() => {}} onClose={() => setCard(null)} />}
    </>
  )
}
