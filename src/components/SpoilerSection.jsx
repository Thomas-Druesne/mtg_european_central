import SectionHeader from './SectionHeader'
import SpoilerGrid from './SpoilerGrid'
import useSpoilers from '../hooks/useSpoilers'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticleSection.css'

const HOME_LIMIT = 4

export default function SpoilerSection() {
  const { latest, updatedAt, loading, error } = useSpoilers()
  const { t } = useLanguage()

  return (
    <section className="home-section">
      <SectionHeader title={t.latestSpoilers} updatedAt={updatedAt} note={t.everyHour} to="/spoilers" />

      {loading && <p className="home-section__status">{t.loading}</p>}
      {!loading && (error || !latest.length) && <p className="home-section__status">{t.spoilersEmpty}</p>}

      <SpoilerGrid cards={latest.slice(0, HOME_LIMIT)} showSet />
    </section>
  )
}
