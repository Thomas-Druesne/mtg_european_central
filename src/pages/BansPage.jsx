import { useMemo, useState } from 'react'
import { ArrowLeft, ExternalLink, Gavel } from 'lucide-react'
import { Link } from '../router/Router'
import useData from '../hooks/useData'
import CardModal from '../components/CardModal'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './BansPage.css'

const EMPTY = { announcements: [] }

// Formats touchés par l'annonce, dans son ordre ; ceux sans changement ne sont pas affichés.
const byFormat = (a) => {
  const names = a.formats?.length ? a.formats : [...new Set(a.changes.map((c) => c.format))]
  return names.map((format) => ({ format, cards: a.changes.filter((c) => c.format === format) })).filter((g) => g.cards.length)
}

export default function BansPage() {
  const { data, loading } = useData('/data/bans.json', EMPTY)
  const { t, locale } = useLanguage()
  const announcements = data.announcements || []
  const [open, setOpen] = useState(null)
  // Toutes les cartes de la page, parcourues avec les flèches de la fenêtre de détail.
  const changes = useMemo(() => (data.announcements || []).flatMap((a) => a.changes), [data])
  const browse = useMemo(() => changes.map((c) => ({ name: c.card })), [changes])
  const formatDate = (iso) => new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="articles-page__header">
        <h1>
          <Gavel size={26} /> {t.bans.title}
        </h1>
        <p>{t.bans.subtitle}</p>
      </header>

      {loading && <p className="articles-page__status">{t.loading}</p>}
      {!loading && !announcements.length && <p className="articles-page__status">{t.bans.empty}</p>}

      <ol className="ban-list">
        {announcements.map((a) => (
          <li key={a.link} className="ban-card">
            <header className="ban-card__head">
              <time dateTime={a.date}>{formatDate(a.date)}</time>
              <h2>
                <a href={a.link} target="_blank" rel="noreferrer">
                  {a.title} <ExternalLink size={14} />
                </a>
              </h2>
              <p>
                {a.description} <span className="ban-card__author">· {a.author}</span>
              </p>
            </header>

            {!a.changes.length && <p className="ban-card__none">{t.bans.noChanges}</p>}

            {byFormat(a).map((g) => (
              <div key={g.format} className="ban-card__format">
                <h3>{g.format}</h3>
                <ul>
                  {g.cards.map((c) => (
                    <li key={c.card}>
                      <button type="button" className="ban-tile" onClick={() => setOpen(changes.indexOf(c))}>
                      <span className="ban-tile__art">{c.art && <img src={c.art} alt="" loading="lazy" />}</span>
                      <span className="ban-tile__name">{c.card}</span>
                      <span className={`ban-tile__status ban-tile__status--${c.status}`}>{t.bans.status[c.status]}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </li>
        ))}
      </ol>

      {open !== null && <CardModal cards={browse} index={open} onChange={setOpen} onClose={() => setOpen(null)} />}
    </section>
  )
}
