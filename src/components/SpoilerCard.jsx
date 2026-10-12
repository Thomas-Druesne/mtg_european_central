import { Check } from 'lucide-react'
import { useOwned } from '../data/collection'
import { useLanguage } from '../i18n/LanguageContext'
import './SpoilerCard.css'

export default function SpoilerCard({ card, showSet = false, selected, onOpen }) {
  const { t, locale } = useLanguage()
  const owned = useOwned()
  const date = card.previewedAt
    ? new Date(card.previewedAt).toLocaleDateString(locale, { day: 'numeric', month: 'short' })
    : ''

  return (
    <button type="button" className={`spoiler-card${selected ? ' is-selected' : ''}`} onClick={onOpen} aria-pressed={selected}>
      <span className="spoiler-card__image">
        <img src={card.image} alt={card.name} loading="lazy" />
        {selected !== undefined && <span className={`spoiler-card__pick${selected ? ' is-on' : ''}`}>{selected && <Check size={14} strokeWidth={3} />}</span>}
        {selected === undefined && owned[card.id] && (
          <span className="spoiler-card__owned" title={t.cardModal.owned}>
            <Check size={14} strokeWidth={3} />
          </span>
        )}
      </span>
      <span className="spoiler-card__body">
        <strong>{card.name}</strong>
        <small>
          {showSet && card.setName ? `${card.setName} · ` : ''}
          {date || (card.number && `#${card.number}`)}
        </small>
      </span>
    </button>
  )
}
