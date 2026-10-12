import SectionHeader from './SectionHeader'
import ArticleGrid from './ArticleGrid'
import useArticles from '../hooks/useArticles'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticleSection.css'

const HOME_LIMIT = 3

export default function ArticleSection() {
  const { articles, updatedAt, loading, error } = useArticles()
  const { t } = useLanguage()

  return (
    <section className="home-section">
      <SectionHeader title={t.latestArticles} updatedAt={updatedAt} note={t.everyHour} to="/articles" />

      {loading && <p className="home-section__status">{t.loading}</p>}
      {!loading && (error || !articles.length) && <p className="home-section__status">{t.empty}</p>}

      <ArticleGrid articles={articles.slice(0, HOME_LIMIT)} compact />
    </section>
  )
}
