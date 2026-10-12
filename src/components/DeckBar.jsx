import { Coins, CircleCheck, Crown, Flame, Gem, Mountain, PawPrint, Shield, Sparkles, TriangleAlert, Zap } from 'lucide-react'
import { countCards } from '../data/decklist'
import { priceOf } from '../data/deckStats'
import { FORMATS } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'

// Ordre et icônes de la barre (comme sur le modèle : planeswalkers, batailles, créatures, rituels, éphémères, artefacts, enchantements, terrains).
const BAR_TYPES = [
  ['planeswalker', Crown],
  ['battle', Shield],
  ['creature', PawPrint],
  ['sorcery', Flame],
  ['instant', Zap],
  ['artifact', Gem],
  ['enchantment', Sparkles],
  ['land', Mountain],
]

/** Barre du deck, collée sous le menu pendant le défilement : cartes, format et légalité, prix, cartes par type. */
export default function DeckBar({ deck, list, format, illegalCount }) {
  const { t, locale } = useLanguage()
  const p = t.deckPage
  const formatName = FORMATS.find(([k]) => k === format)?.[1] || t.decks.casual
  const price = list ? priceOf([...list.main, ...list.side]) : null
  const perType = (type) => (list ? countCards(list.main.filter((c) => c.type === type)) : 0)

  return (
    <div className="deck-bar" role="region" aria-label={p.barLabel}>
      <div className="deck-bar__inner">
        <span className="deck-bar__count">
          <strong>{deck.count}</strong> {p.mainDeck} <i>/</i> <strong>{deck.sideCount}</strong> {p.sideboard}
        </span>

        <span className="deck-bar__format">
          {illegalCount > 0 ? <TriangleAlert size={16} /> : <CircleCheck size={16} />} {formatName}
          {illegalCount > 0 && <em className="deck-bar__illegal">{p.illegalCount(illegalCount)}</em>}
        </span>

        {price !== null && (
          <span className="deck-bar__price" title={p.priceTitle}>
            <Coins size={16} /> {price.toLocaleString(locale, { style: 'currency', currency: 'EUR' })}
          </span>
        )}

        <ul className="deck-bar__types">
          {BAR_TYPES.map(([type, Icon]) => (
            <li key={type} title={t.deck.types[type]}>
              <Icon size={15} aria-hidden="true" /> <span className="sr-only">{t.deck.types[type]}</span>
              {perType(type)}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
