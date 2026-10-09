import { ArrowRight } from 'lucide-react'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import '../pages/MetagamePage.css'

// Toute la carte mène au metagame du format (le bouton n'est qu'un repère visuel).
export default function FormatCard({ format: f }) {
  const { t, lang } = useLanguage()
  const hasData = f.top8 || f.goldfish

  const content = (
    <>
      <div className="format-card__art">
        <img src={f.art} alt={f.card} loading="lazy" />
      </div>
      <div className="format-card__body">
        <h3>{f.name}</h3>
        <p>{f.desc[lang] || f.desc.en}</p>
        {hasData ? (
          <span className="format-card__cta">
            {t.metagame.seeMeta} <ArrowRight size={14} />
          </span>
        ) : (
          <span className="format-card__cta format-card__cta--off">{t.metagame.noData}</span>
        )}
      </div>
    </>
  )

  return hasData ? (
    <Link to={`/metagame/${f.slug}`} className="format-card">
      {content}
    </Link>
  ) : (
    <article className="format-card">{content}</article>
  )
}
