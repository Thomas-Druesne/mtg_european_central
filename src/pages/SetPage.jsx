import { useEffect, useState } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { Link } from '../router/Router'
import SpoilerGrid from '../components/SpoilerGrid'
import { loadSetCards, loadSets, matchesWords } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './CollectionPage.css'
import SetIcon from '../components/SetIcon'

// Toutes les cartes d'un set, par numéro de collection ; clic = fenêtre de carte (légalités, prix…).
export default function SetPage({ code }) {
  const { t, locale } = useLanguage()
  const [set, setSet] = useState(null)
  const [cards, setCards] = useState(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    loadSets().then((sets) => setSet(sets.find((s) => s.code === code) || null), () => {})
    loadSetCards(code).then(setCards, () => setError(true))
  }, [code])

  const visible = (cards || []).filter((c) => matchesWords(query, c.name, c.number))

  return (
    <section className="articles-page">
      <Link to="/cards" className="articles-page__back">
        <ArrowLeft size={16} /> {t.collection.back}
      </Link>

      <header className="set-header">
        {set && <SetIcon src={set.icon} className="set-header__icon" />}
        <div>
          <h1>{set?.name || code.toUpperCase()}</h1>
          {set && (
            <p>
              {code.toUpperCase()} · {new Date(set.date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })} ·{' '}
              {t.collection.cardCount(cards ? visible.length : set.count)}
            </p>
          )}
        </div>
      </header>

      <label className="collection-search">
        <Search size={16} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.collection.searchCards} autoFocus />
      </label>

      {!cards && !error && <p className="articles-page__status">{t.loading}</p>}
      {error && <p className="articles-page__status">{t.collection.error}</p>}
      {cards && <SpoilerGrid cards={visible} />}
    </section>
  )
}
