import { ArrowRight, RefreshCw } from 'lucide-react'
import { Link } from '../router/Router'
import { useLanguage } from '../i18n/LanguageContext'
import './SectionHeader.css'

export default function SectionHeader({ title, updatedAt, note, to }) {
  const { t, locale } = useLanguage()

  const formatTime = (iso) =>
    new Date(iso).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })

  return (
    <div className="section-header">
      <div>
        <h2>{title}</h2>
        {updatedAt && (
          <p className="section-header__updated">
            <RefreshCw size={12} /> {t.updatedAt} {formatTime(updatedAt)}
            {note && ` · ${note}`}
          </p>
        )}
      </div>
      {to && (
        <Link to={to} className="section-header__more">
          {t.seeAll} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}
