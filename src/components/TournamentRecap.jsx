import { ChevronRight, Users } from 'lucide-react'
import { Link } from '../router/Router'
import useData from '../hooks/useData'
import { useLanguage } from '../i18n/LanguageContext'
import './TournamentRecap.css'

const EMPTY = { events: [] }

/** Récap des principaux tournois européens des 6 derniers mois (données MTGTop8, mises à jour chaque jour à 6 h) ; chaque ligne ouvre la page du tournoi. */
export default function TournamentRecap() {
  const { t, locale } = useLanguage()
  const r = t.topics.recap
  const { data, loading } = useData('/data/tournaments.json', EMPTY)
  const events = data.events || []
  const day = (iso) => new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: 'short', timeZone: 'UTC' })

  return (
    <div className="metagame-group">
      <h2 className="metagame-group__title">{r.title}</h2>
      <p className="recap__intro">{r.intro}</p>
      {loading && <p className="recap__empty">{t.loading}</p>}
      {!loading && !events.length && <p className="recap__empty">{r.empty}</p>}
      <ul className="recap">
        {events.map((e) => (
          <li key={e.id}>
            <Link to={`/tournaments/${e.id}`}>
              <time dateTime={e.date}>{day(e.date)}</time>
              <span className={`recap__format recap__format--${e.slug}`}>{e.format}</span>
              <strong>{e.name}</strong>
              <span className="recap__players" title={r.players}>
                <Users size={14} /> {e.players}
              </span>
              <ChevronRight size={18} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
