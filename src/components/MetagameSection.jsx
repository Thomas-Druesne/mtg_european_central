import SectionHeader from './SectionHeader'
import FormatCard from './FormatCard'
import { metagameFormats } from '../data/metagame'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticleSection.css'

const HOME_FORMATS = ['Standard', 'Modern', 'Pioneer']
const homeFormats = HOME_FORMATS.map((name) => metagameFormats.find((f) => f.name === name))

export default function MetagameSection() {
  const { t } = useLanguage()

  return (
    <section className="home-section">
      <SectionHeader title={t.metagame.title} to="/metagame" />
      <div className="metagame-grid metagame-grid--home">
        {homeFormats.map((f) => (
          <FormatCard key={f.name} format={f} />
        ))}
      </div>
    </section>
  )
}
