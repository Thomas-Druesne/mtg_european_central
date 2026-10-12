import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Newspaper } from 'lucide-react'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import useData from '../hooks/useData'
import './Hero.css'

const AUTOPLAY_MS = 8000
const EMPTY = { headlines: [] }

// Carrousel de l'accueil : les grosses news de la semaine (public/data/headlines.json, choisies chaque lundi par scripts/fetch-headlines.js).
export default function Hero() {
  const { t, lang, locale } = useLanguage()
  const { headlines } = useData('/data/headlines.json', EMPTY).data
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = headlines.length
  const go = (i) => setIndex((i + count) % count)

  // Défilement automatique, suspendu au survol / focus et si l'utilisateur préfère moins d'animations.
  useEffect(() => {
    if (count < 2 || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [index, count, paused])

  const news = headlines[index]
  if (!news) return null

  return (
    <section
      className="hero"
      aria-roledescription="carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {/* key : chaque diapositive rejoue le fondu d'entrée */}
      <div key={index} className="hero__slide">
        <div className="hero__art hero__art--news" style={{ backgroundImage: `url(${news.image})` }} role="img" aria-label="" />

        <div className="hero__content">
          <span className="hero__eyebrow">
            {t.hero.headline} · {new Date(news.date).toLocaleDateString(locale, { day: 'numeric', month: 'long' })}
          </span>
          <h1 className="hero__news-title">{news.title[lang] || news.title.original}</h1>
          <div className="hero__actions">
            <a href={news.link} target="_blank" rel="noreferrer" className="hero__btn hero__btn--primary">
              <ExternalLink size={16} /> {t.hero.readMore}
            </a>
            <Link to="/articles" className="hero__btn">
              <Newspaper size={16} /> {t.hero.ctaArticles}
            </Link>
          </div>
        </div>
      </div>

      {count > 1 && (
        <div className="hero__nav">
          <button type="button" onClick={() => go(index - 1)} aria-label={t.hero.prev}>
            <ChevronLeft size={18} />
          </button>
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" className={`hero__dot${i === index ? ' is-on' : ''}`} onClick={() => go(i)} aria-label={t.hero.goTo(i + 1)} aria-current={i === index} />
          ))}
          <button type="button" onClick={() => go(index + 1)} aria-label={t.hero.next}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  )
}
