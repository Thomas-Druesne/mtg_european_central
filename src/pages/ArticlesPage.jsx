import { useMemo, useState } from 'react'
import { Link } from '../router/Router'
import { ArrowLeft } from 'lucide-react'
import ArticleGrid from '../components/ArticleGrid'
import useArticles from '../hooks/useArticles'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'

const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

export default function ArticlesPage() {
  const { articles, loading, error } = useArticles()
  const { t } = useLanguage()
  const [now] = useState(() => Date.now())

  const recent = useMemo(
    () => articles.filter((a) => a.date && now - new Date(a.date) <= MAX_AGE_MS),
    [articles, now],
  )
  const visible = recent

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="articles-page__header">
        <h1>{t.allArticles}</h1>
        <p>
          {t.last30Days} · {t.articleCount(visible.length)}
        </p>
      </header>

      {loading && <p className="articles-page__status">{t.loading}</p>}
      {!loading && (error || !recent.length) && <p className="articles-page__status">{t.empty}</p>}

      <ArticleGrid articles={visible} />
    </section>
  )
}
