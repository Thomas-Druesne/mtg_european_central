import { useEffect, useState } from 'react'
import { useRouter } from './router/Router'
import Sidebar from './components/Sidebar'
import Topbar from './components/Topbar'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import HomePage from './pages/HomePage'
import ArticlesPage from './pages/ArticlesPage'
import SpoilersPage from './pages/SpoilersPage'
import RulesPage from './pages/RulesPage'
import BansPage from './pages/BansPage'
import MetagamePage from './pages/MetagamePage'
import FormatMetaPage from './pages/FormatMetaPage'
import TopicPage from './pages/TopicPage'
import SetListPage from './pages/SetListPage'
import CollectionPage from './pages/CollectionPage'
import WishlistPage from './pages/WishlistPage'
import AccountPage from './pages/AccountPage'
import SettingsPage from './pages/SettingsPage'
import TournamentPage from './pages/TournamentPage'
import GoldfishPage from './pages/GoldfishPage'
import DecksPage from './pages/DecksPage'
import ExplorePage from './pages/ExplorePage'
import DeckPage from './pages/DeckPage'
import SetPage from './pages/SetPage'
import { metagameFormats } from './data/metagame'
import './App.css'

const pages = {
  '/articles': <ArticlesPage />,
  '/spoilers': <SpoilersPage />,
  '/bans': <BansPage />,
  '/metagame': <MetagamePage />,
  '/rules': <RulesPage />,
  '/collection': <CollectionPage />,
  '/wishlist': <WishlistPage />,
  '/account': <AccountPage />,
  '/login': <AccountPage login />,
  '/goldfishing': <GoldfishPage />,
  '/decks': <ExplorePage />,
  '/deckbuilding': <DecksPage />,
  '/edh': <TopicPage key="edh" topic="edh" />,
  '/draft-sealed': <TopicPage key="limited" topic="limited" />,
  '/tournaments': <TopicPage key="tournaments" topic="tournaments" />,
}

// /metagame/<format>[/<archétype>] : même composant pour les deux vues (key = format), les filtres sont conservés.
function metagamePage(pathname) {
  const [, , slug, arch] = pathname.split('/')
  const format = metagameFormats.find((f) => f.slug === slug && (f.top8 || f.goldfish))
  return format && <FormatMetaPage key={slug} format={format} archetype={arch ? decodeURIComponent(arch) : null} />
}

export default function App() {
  const [open, setOpen] = useState(() => window.innerWidth > 900)
  const { pathname } = useRouter()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  const closeOnMobile = () => window.innerWidth <= 900 && setOpen(false)

  return (
    <div className={`layout ${open ? 'layout--open' : ''}`}>
      <Sidebar open={open} onToggle={() => setOpen(!open)} onNavigate={closeOnMobile} />
      <div className="layout__main">
        <Topbar onMenu={() => setOpen(true)} />
        <main>
          {pathname === '/cards' ? (
            <SetListPage />
          ) : pathname.startsWith('/tournaments/') ? (
            <TournamentPage key={pathname} id={pathname.split('/')[2]} />
          ) : pathname.startsWith('/account/') ? (
            <SettingsPage key={pathname} section={pathname.split('/')[2]} />
          ) : pathname.startsWith('/decks/') ? (
            <DeckPage key={pathname} id={pathname.split('/')[2]} />
          ) : pathname.startsWith('/cards/') ? (
            <SetPage key={pathname} code={pathname.split('/')[2]} />
          ) : (
            pages[pathname] || (pathname.startsWith('/metagame/') && metagamePage(pathname)) || <HomePage />
          )}
        </main>
        <Footer />
        <BackToTop />
      </div>
    </div>
  )
}
