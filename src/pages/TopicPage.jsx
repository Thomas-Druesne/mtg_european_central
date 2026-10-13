import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Link } from '../router/Router'
import EventLocator from '../components/EventLocator'
import TournamentRecap from '../components/TournamentRecap'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './MetagamePage.css'

// Pages thématiques : une carte par site utile (logo, description traduite dans t.topics.<page>.<clé>).
const topics = {
  edh: [
    { key: 'edhrec', name: 'EDHREC', url: 'https://edhrec.com/', logo: '/images/sites/edhrec.png' },
    { key: 'moxfield', name: 'Moxfield', url: 'https://moxfield.com/', logo: '/images/sites/moxfield.png' },
    { key: 'archidekt', name: 'Archidekt', url: 'https://archidekt.com/', logo: '/images/sites/archidekt.png' },
    { key: 'spellbook', name: 'Commander Spellbook', url: 'https://commanderspellbook.com/', logo: '/images/sites/spellbook.png' },
    { key: 'edhtop16', name: 'EDHTop16', url: 'https://edhtop16.com/', logo: '/images/sites/edhtop16.png' },
    { key: 'cedhdb', name: 'cEDH Decklist Database', url: 'https://cedh-decklist-database.com/', logo: '/images/sites/cedhdb.svg' },
    { key: 'mtgdc', name: 'Duel Commander', url: 'https://www.mtgdc.info/', logo: '/images/sites/mtgdc.png' },
    { key: 'spelltable', name: 'SpellTable', url: 'https://spelltable.wizards.com/', logo: '/images/sites/spelltable.svg' },
  ],
  limited: [
    { key: 'draftsim', name: 'Draftsim', url: 'https://draftsim.com/', logo: '/images/sites/draftsim.png' },
    { key: 'seventeenLands', name: '17Lands', url: 'https://www.17lands.com/', logo: '/images/sites/17lands.png' },
    { key: 'cubeCobra', name: 'Cube Cobra', url: 'https://cubecobra.com/', logo: '/images/sites/cubecobra.png' },
  ],
  tournaments: [
    { key: 'melee', name: 'MTGMelee', url: 'https://melee.gg/', logo: '/images/sites/melee.png' },
    { key: 'fanfinity', name: 'Fanfinity', url: 'https://www.fanfinity.gg/', logo: '/images/sites/fanfinity.jpg', bg: '#e5f4b3', fill: true },
    // fill : image carrée qui remplit toute la zone (son fond est celui de la carte) ; bg : fond du logo (celui de GetPaird est sombre, il lui faut un fond clair)
    { key: 'paird', name: 'GetPaird', url: 'https://getpaird.io/', logo: '/images/sites/paird.png', bg: '#fff' },
  ],
}

export default function TopicPage({ topic }) {
  const { t } = useLanguage()
  const text = t.topics[topic]

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="articles-page__header">
        <h1>{t.nav[topic]}</h1>
        <p>{text.subtitle}</p>
      </header>

      {topic === 'tournaments' && <EventLocator />}

      <div className="metagame-group">
        <h2 className="metagame-group__title">{t.topics.tools}</h2>
        <div className="metagame-grid metagame-grid--home">
          {topics[topic].map((s) => (
            <a key={s.key} href={s.url} target="_blank" rel="noreferrer" className="format-card">
              <div className="format-card__art format-card__art--logo" style={s.bg ? { background: s.bg } : undefined}>
                <img src={s.logo} alt={s.name} loading="lazy" style={s.fill ? { objectFit: 'cover', padding: 0 } : undefined} />
              </div>
              <div className="format-card__body">
                <h3>{s.name}</h3>
                <p>{text[s.key]}</p>
                <span className="format-card__cta">
                  {t.topics.visit} <ExternalLink size={14} />
                </span>
              </div>
            </a>
          ))}
        </div>
      </div>

      {topic === 'tournaments' && <TournamentRecap />}
    </section>
  )
}
