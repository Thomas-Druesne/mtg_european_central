import { useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { Link } from '../router/Router'
import SpoilerGrid from '../components/SpoilerGrid'
import useSpoilers from '../hooks/useSpoilers'
import { useLanguage } from '../i18n/LanguageContext'
import './SpoilersPage.css'
import SetIcon from '../components/SetIcon'

const dayKey = (iso) => (iso ? iso.slice(0, 10) : 'unknown')

export default function SpoilersPage() {
  const { sets, loading, error } = useSpoilers()
  const { t, locale } = useLanguage()
  const [selected, setSelected] = useState(null)

  const current = sets.find((s) => s.code === selected) || sets[0]

  const groups = useMemo(() => {
    if (!current) return []
    const map = new Map()
    current.cards.forEach((card) => {
      const key = dayKey(card.previewedAt)
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(card)
    })
    return [...map.entries()]
  }, [current])

  const formatDate = (iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
    new Date(iso).toLocaleDateString(locale, opts)

  return (
    <section className="spoilers-page">
      <Link to="/" className="spoilers-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="spoilers-page__header">
        <h1>{t.spoilersTitle}</h1>
        <p>{t.spoilersSubtitle}</p>
      </header>

      {loading && <p className="spoilers-page__status">{t.loading}</p>}
      {!loading && (error || !sets.length) && <p className="spoilers-page__status">{t.spoilersEmpty}</p>}

      {sets.length > 0 && (
        <div className="set-tabs" role="tablist">
          {sets.map((set) => (
            <button
              key={set.code}
              role="tab"
              aria-selected={set.code === current.code}
              className={`set-tab ${set.code === current.code ? 'set-tab--active' : ''}`}
              onClick={() => setSelected(set.code)}
            >
              <SetIcon src={set.icon} className="set-tab__icon" />
              <span className="set-tab__text">
                <strong>{set.name}</strong>
                <small>{t.cardsRevealed(set.cards.length, set.total)}</small>
              </span>
            </button>
          ))}
        </div>
      )}

      {current && (
        <>
          <div className="set-banner">
            <SetIcon src={current.icon} className="set-banner__icon" />
            <div>
              <h2>{current.name}</h2>
              <p>
                {t.releaseDate} {formatDate(current.releasedAt)} · {t.cardsRevealed(current.cards.length, current.total)}
              </p>
            </div>
          </div>

          {groups.map(([day, cards]) => (
            <div key={day} className="spoil-day">
              <h3 className="spoil-day__title">
                {day === 'unknown' ? t.unknownDate : formatDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}
                <span>{cards.length}</span>
              </h3>
              <SpoilerGrid cards={cards} browse={current.cards} />
            </div>
          ))}
        </>
      )}
    </section>
  )
}
