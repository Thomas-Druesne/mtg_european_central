import { useEffect, useState } from 'react'
import { ArrowLeft, Search } from 'lucide-react'
import { Link } from '../router/Router'
import SetIcon from '../components/SetIcon'
import { COLUMNS, loadSets, matchesWords } from '../data/scryfall'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './CollectionPage.css'

export default function SetListPage() {
  const { t, locale } = useLanguage()
  const [sets, setSets] = useState(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')

  useEffect(() => {
    loadSets().then(setSets, () => setError(true))
  }, [])

  const visible = (sets || []).filter((s) => matchesWords(query, s.name, s.code))

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="articles-page__header">
        <h1>{t.nav.cards}</h1>
        <p>{sets ? t.collection.setCount(visible.length) : t.collection.subtitle}</p>
      </header>

      <label className="collection-search">
        <Search size={16} />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.collection.searchSets} autoFocus />
      </label>

      {!sets && !error && <p className="articles-page__status">{t.loading}</p>}
      {error && <p className="articles-page__status">{t.collection.error}</p>}

      {sets && (
        <div className="set-columns">
          {COLUMNS.map((col) => {
            const list = visible.filter((s) => s.column === col)
            return (
              <div key={col} className="set-column">
                <h2 className="set-column__title">
                  {t.collection.columns[col]} <span>{list.length}</span>
                </h2>
                {list.map((s) => (
                  <Link key={s.code} to={`/cards/${s.code}`} className="set-item">
                    <SetIcon src={s.icon} className="set-item__icon" loading="lazy" />
                    <span className="set-item__text">
                      <strong>{s.name}</strong>
                      <small>
                        {s.code.toUpperCase()} · {new Date(s.date).toLocaleDateString(locale, { month: 'short', year: 'numeric' })} · {t.collection.cardCount(s.count)}
                      </small>
                    </span>
                  </Link>
                ))}
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
