import Avatar from './Avatar'
import SectionHeader from './SectionHeader'
import { Link } from '../router/Router'
import { Clock } from 'lucide-react'
import { useDecks } from '../data/decks'
import { ago } from '../data/explore'
import { FORMATS } from '../data/formats'
import { useProfile } from '../data/profile'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticleSection.css'
import '../pages/ExplorePage.css'

const HOME_LIMIT = 4
const stamp = (d) => Date.parse(d.updated || d.created) || 0
const symbol = (c) => `https://svgs.scryfall.io/card-symbols/${c}.svg`

/** Accueil : les 4 derniers decks modifiés par l'utilisateur ; rien s'il n'en a pas. */
export default function MyDecksSection() {
  const { t, locale } = useLanguage()
  const profile = useProfile()
  const decks = Object.values(useDecks()).sort((a, b) => stamp(b) - stamp(a)).slice(0, HOME_LIMIT)
  if (!decks.length) return null

  return (
    <section className="home-section">
      <SectionHeader title={t.decks.title} to="/deckbuilding" />
      <ul className="xp-grid">
        {decks.map((d) => (
          <li key={d.id} className="xp-card">
            <Link to={`/decks/${d.id}`} className="xp-tile" style={d.art ? { '--art': `url(${d.art})` } : undefined}>
              <strong>{d.name}</strong>
              <em>{FORMATS.find(([k]) => k === d.format)?.[1] || t.decks.casual}</em>
              <span className="xp-tile__colors">
                {(d.colors || []).map((c) => (
                  <img key={c} src={symbol(c)} alt={c} />
                ))}
              </span>
            </Link>
            <div className="xp-creator">
              <span>
                <Avatar image={profile.avatarImage} name={profile.name || t.profile.guest} />
                {profile.name || t.profile.guest}
              </span>
              <time dateTime={new Date(stamp(d)).toISOString()}>
                <Clock size={12} /> {ago(stamp(d), locale)}
              </time>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
