import { useState } from 'react'
import { CalendarDays } from 'lucide-react'
import { fallbackArt } from '../data/fallbackArt'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticleCard.css'

const pick = (value, lang) => (typeof value === 'string' ? value : value?.[lang] || value?.original || '')

export default function ArticleCard({ article }) {
  const { lang, locale } = useLanguage()
  const { author, date, image, link } = article
  const title = pick(article.title, lang)
  const category = pick(article.category, lang)
  // Image absente ou qui ne charge pas : une illustration de carte choisie d'après l'article, pour qu'il y en ait toujours une.
  const [broken, setBroken] = useState(false)
  const src = image && !broken ? image : fallbackArt(article.id || link)

  const formatDate = (iso) =>
    iso ? new Date(iso).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : ''

  return (
    <a href={link} target="_blank" rel="noopener noreferrer" className="article-card">
      <div className="article-card__image">
        <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} />
      </div>
      <div className="article-card__body">
        <span className="article-card__tag">{category}</span>
        <h3 lang={lang}>{title}</h3>
        <div className="article-card__meta">
          <span className="article-card__author">
            <span className="article-card__avatar">{author[0]}</span>
            {author}
          </span>
          <span className="article-card__date">
            <CalendarDays size={14} />
            {formatDate(date)}
          </span>
        </div>
      </div>
    </a>
  )
}
