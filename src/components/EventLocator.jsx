import { useState } from 'react'
import { ExternalLink, LoaderCircle, LocateFixed, MapPin, Search } from 'lucide-react'
import { locatorUrl, reverseCity } from '../data/locator'
import { useLanguage } from '../i18n/LanguageContext'
import './EventLocator.css'

const open = (url) => window.open(url, '_blank', 'noopener')

/**
 * « Autour de moi » : retrouve la ville de l'utilisateur (géolocalisation du navigateur, avec son accord) puis ouvre la recherche
 * du localisateur officiel de Wizards dans un nouvel onglet. Saisie manuelle en secours. Aucune donnée de Wizards n'est lue ici.
 */
export default function EventLocator() {
  const { t } = useLanguage()
  const l = t.topics.tournaments.locator
  const [state, setState] = useState({ status: 'idle' }) // idle | locating | found | error
  const [query, setQuery] = useState('')

  const fail = (message) => setState({ status: 'error', message })
  const locate = () => {
    if (!navigator.geolocation) return fail(l.unavailable)
    setState({ status: 'locating' })
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const city = await reverseCity(coords)
          if (!city) return fail(l.notFound)
          const url = locatorUrl(city)
          // Ouverture automatique ; si le navigateur la bloque (clic trop ancien), le lien affiché ci-dessous prend le relais.
          open(url)
          setState({ status: 'found', city, url })
        } catch {
          fail(l.notFound)
        }
      },
      (err) => fail(err.code === 1 ? l.denied : err.code === 3 ? l.timeout : l.unavailable),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    )
  }
  const search = (e) => {
    e.preventDefault()
    if (query.trim()) open(locatorUrl(query))
  }

  return (
    <section className="locator" aria-labelledby="locator-title">
      <div className="locator__icon" aria-hidden="true">
        <MapPin size={34} />
      </div>

      <div className="locator__main">
        <h2 id="locator-title">{l.title}</h2>
        <p>{l.text}</p>
        <p className={`locator__status${state.status === 'error' ? ' is-error' : ''}`} role="status">
          {state.status === 'locating' && l.locating}
          {state.status === 'error' && state.message}
          {state.status === 'found' && (
            <>
              {l.found(state.city)}{' '}
              <a href={state.url} target="_blank" rel="noreferrer">
                {l.openLocator} <ExternalLink size={13} />
              </a>
            </>
          )}
        </p>
      </div>

      <div className="locator__actions">
        <button type="button" className="locator__locate" onClick={locate} disabled={state.status === 'locating'}>
          {state.status === 'locating' ? <LoaderCircle size={18} className="locator__spin" /> : <LocateFixed size={18} />} {l.locate}
        </button>
        <span className="locator__or">{l.or}</span>
        <form className="locator__form" onSubmit={search}>
          <label className="sr-only" htmlFor="locator-query">
            {l.placeholder}
          </label>
          <input id="locator-query" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={l.placeholder} autoComplete="address-level2" />
          <button type="submit" disabled={!query.trim()} aria-label={l.search} title={l.search}>
            <Search size={18} />
          </button>
        </form>
      </div>

      <p className="locator__legal">
        {l.privacy} {l.official} {l.osm}{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap
        </a>
        .
      </p>
    </section>
  )
}
