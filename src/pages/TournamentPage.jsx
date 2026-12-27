import { useState } from 'react'
import { ArrowLeft, ExternalLink, Users } from 'lucide-react'
import { Link } from '../router/Router'
import DeckModal from '../components/DeckModal'
import useData from '../hooks/useData'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './TournamentPage.css'

const EMPTY = { standings: [] }

/** Un tournoi : en-tête, classement et decklists (ouvertes dans la fenêtre de deck). Données MTGTop8. */
export default function TournamentPage({ id }) {
  const { t, locale } = useLanguage()
  const r = t.topics.recap
  const { data, loading, error } = useData(`/data/tournaments/${id}.json`, EMPTY)
  const [deck, setDeck] = useState(null)
  const date = data.date && new Date(data.date).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <section className="articles-page tour">
      <Link to="/tournaments" className="articles-page__back">
        <ArrowLeft size={16} /> {t.nav.tournaments}
      </Link>

      {loading && <p className="articles-page__status">{t.loading}</p>}
      {!loading && error && <p className="articles-page__status">{r.notFound}</p>}

      {data.name && (
        <>
          <header className="articles-page__header">
            <h1>{data.name}</h1>
            <p className="tour__meta">
              <span className={`recap__format recap__format--${data.slug}`}>{data.format}</span>
              <span>{date}</span>
              <span>
                <Users size={14} /> {data.players} {r.players.toLowerCase()}
              </span>
              <a href={data.url} target="_blank" rel="noreferrer">
                MTGTop8 <ExternalLink size={13} />
              </a>
            </p>
          </header>

          <ol className="tour__list">
            {data.standings.map((s) => (
              <li key={s.deckId}>
                <button type="button" onClick={() => setDeck({ id: s.deckId, url: `https://www.mtgtop8.com/event?e=${id}&d=${s.deckId}`, title: `${s.deck} · ${s.player || '?'}`, subtitle: [data.name, t.deck.rank(s.rank), date].join(' · ') })}>
                  <span className="tour__rank">{s.rank}</span>
                  <strong>{s.deck}</strong>
                  <span className="tour__player">{s.player}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}

      {deck && <DeckModal key={deck.id} deck={deck} onClose={() => setDeck(null)} />}
    </section>
  )
}
