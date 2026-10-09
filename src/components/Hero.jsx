import { useEffect, useState } from 'react'
import { ChevronLeft, ChevronRight, ExternalLink, Newspaper, Sparkles } from 'lucide-react'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import useData from '../hooks/useData'
import './Hero.css'

// Illustration servie par le CDN Scryfall (art_crop ≈ 626px, d'où le fondu qui masque la résolution)
const ART = 'https://cards.scryfall.io/art_crop/front/2/0/20bb8c55-4b0b-425f-8201-b54fa2fdde86.jpg?1788329228'
const AUTOPLAY_MS = 8000
const EMPTY = { headlines: [] }

// Carrousel de l'accueil : présentation du site, puis les grosses news de la semaine
// (public/data/headlines.json, choisies chaque lundi par scripts/fetch-headlines.js).
export default function Hero() {
  const { t, lang, locale } = useLanguage()
  const { headlines } = useData('/data/headlines.json', EMPTY).data
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const count = headlines.length + 1
  const go = (i) => setIndex((i + count) % count)

  // Défilement automatique, suspendu au survol / focus et si l'utilisateur préfère moins d'animations.
  useEffect(() => {
    if (count < 2 || paused || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS)
    return () => clearTimeout(id)
  }, [index, count, paused])

  const news = index > 0 && headlines[index - 1]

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
        <div
          className={`hero__art${news ? ' hero__art--news' : ''}`}
          style={{ backgroundImage: `url(${news ? news.image || ART : ART})` }}
          role="img"
          aria-label={news ? '' : 'The Theorist, Jace Beleren'}
        />

        <div className="hero__content">
          {news ? (
            <>
              <span className="hero__eyebrow">
                {t.hero.headline} · {new Date(news.date).toLocaleDateString(locale, { day: 'numeric', month: 'long' })}
              </span>
              <h2 className="hero__news-title">{news.title[lang] || news.title.original}</h2>
              <div className="hero__actions">
                <a href={news.link} target="_blank" rel="noreferrer" className="hero__btn hero__btn--primary">
                  <ExternalLink size={16} /> {t.hero.readMore}
                </a>
                <Link to="/articles" className="hero__btn">
                  <Newspaper size={16} /> {t.hero.ctaArticles}
                </Link>
              </div>
            </>
          ) : (
            <>
              <span className="hero__eyebrow">{t.hero.eyebrow}</span>
              <h1 className="hero__title">
                MTG <span>European</span>
                <br />
                Central
              </h1>
              <p className="hero__baseline">{t.hero.baseline}</p>
              <div className="hero__actions">
                <Link to="/spoilers" className="hero__btn hero__btn--primary">
                  <Sparkles size={16} /> {t.hero.ctaSpoilers}
                </Link>
                <Link to="/articles" className="hero__btn">
                  <Newspaper size={16} /> {t.hero.ctaArticles}
                </Link>
              </div>
            </>
          )}
        </div>

        {!news && (
          <p className="hero__credit">
            {t.hero.credit} : Ekaterina Burmak · The Theorist, Jace Beleren
          </p>
        )}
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
