import { ExternalLink } from 'lucide-react'
import { Link } from '../router/Router'
import { navItems } from '../data/navigation'
import { useLanguage } from '../i18n/LanguageContext'
import './Footer.css'

// Liens internes = pages existantes ; liens externes = sources réellement utilisées par le site.
const columns = (t) => [
  {
    title: t.footer.explore,
    wide: true,
    links: navItems.filter((item) => item.to).map((item) => [t.nav[item.key], item.to]),
  },
  {
    title: t.footer.resources,
    links: [
      ['Comprehensive Rules', '/rules'],
      [t.footer.banList, 'https://magic.wizards.com/en/banned-restricted-list'],
      ['Magic Judges', 'https://blogs.magicjudges.org/rules/'],
      ['Wizards of the Coast', 'https://magic.wizards.com'],
    ],
  },
  {
    title: t.footer.sources,
    links: [
      ['MTGTop8', 'https://www.mtgtop8.com'],
      ['Scryfall', 'https://scryfall.com'],
      ['MTGGoldfish', 'https://www.mtggoldfish.com'],
      ['MTGDecks', 'https://mtgdecks.net'],
      ['EDHREC', 'https://edhrec.com'],
    ],
  },
]

const isExternal = (url) => url.startsWith('http')
const YEAR = new Date().getFullYear()

export default function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="footer">
      <div className="footer__main">
        <div className="footer__brand">
          <Link to="/" className="footer__logo">
            MTG <span>EUROPEAN</span>
            <br />
            CENTRAL
          </Link>
          <p>{t.footer.baseline}</p>
        </div>

        {columns(t).map((col) => (
          <nav key={col.title} className={`footer__col${col.wide ? ' footer__col--wide' : ''}`} aria-label={col.title}>
            <h3>{col.title}</h3>
            <ul>
              {col.links.map(([label, url]) => (
                <li key={label}>
                  {isExternal(url) ? (
                    <a href={url} target="_blank" rel="noreferrer">
                      {label} <ExternalLink size={11} />
                    </a>
                  ) : (
                    <Link to={url}>{label}</Link>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="footer__sub">
        <div className="footer__legal">
          <p>
            © {YEAR} MTG European Central · {t.footer.cardImages}{' '}
            <a href="https://scryfall.com" target="_blank" rel="noreferrer">Scryfall</a>
          </p>
          <p>
            {t.footer.disclaimer}{' '}
            <a href="https://company.wizards.com/en/legal/fancontentpolicy" target="_blank" rel="noreferrer">
              Fan Content Policy
            </a>
            . {t.footer.notEndorsed} © Wizards of the Coast LLC.
          </p>
        </div>
      </div>
    </footer>
  )
}
