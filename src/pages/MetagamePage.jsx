import { ArrowLeft } from 'lucide-react'
import { Link } from '../router/Router'
import FormatCard from '../components/FormatCard'
import { metagameGroups } from '../data/metagame'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './MetagamePage.css'

export default function MetagamePage() {
  const { t } = useLanguage()

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="articles-page__header">
        <h1>{t.metagame.title}</h1>
        <p>{t.metagame.subtitle}</p>
      </header>

      {metagameGroups.map((group) => (
        <div key={group.key} className="metagame-group">
          <h2 className="metagame-group__title">{t.metagame.groups[group.key]}</h2>
          <div className="metagame-grid">
            {group.formats.map((f) => (
              <FormatCard key={f.name} format={f} />
            ))}
          </div>
        </div>
      ))}
    </section>
  )
}
