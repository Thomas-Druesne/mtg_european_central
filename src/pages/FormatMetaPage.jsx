import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowLeft, ArrowUpRight, ChevronRight, Crown, Search } from 'lucide-react'
import { Link } from '../router/Router'
import useData from '../hooks/useData'
import DeckModal from '../components/DeckModal'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './FormatMetaPage.css'

const EMPTY = { updatedAt: null, banDate: null, archetypes: [], events: [], decks: [] }
const PERIODS = [7, 14, 30, 60, 90, 365]
// Part sur 30 jours affichée en plus de la période choisie, comme repère commun.
const REF_DAYS = 30
const DAY = 24 * 60 * 60 * 1000
const dayKey = (ms) => new Date(ms).toISOString().slice(0, 10)
const archPath = (slug, name) => `/metagame/${slug}/${encodeURIComponent(name)}`

// Parts par archétype sur [from, to[, decks antérieurs au dernier ban exclus si demandé.
function shares(decks, from, to, minDay) {
  const counts = new Map()
  let total = 0
  for (const [day, a] of decks) {
    if (day < from || day >= to || day < minDay) continue
    counts.set(a, (counts.get(a) || 0) + 1)
    total++
  }
  return { counts, total }
}

// Couronne des tournois de plus de 16 joueurs : or = vainqueur, argent = top 4, bronze = top 8.
// Place MTGTop8 : « 1 », « 2 », « 3-4 », « 5-8 »…
function crownOf(rank, players) {
  const place = parseInt(rank, 10)
  if (!(players > 16) || !place) return null
  if (place === 1) return 'gold'
  if (place <= 4) return 'silver'
  if (place <= 8) return 'bronze'
  return null
}

/**
 * Metagame d'un format. Sans `archetype` : liste des archétypes ; avec : decks de cet archétype.
 * La période et le filtre de ban sont partagés entre les deux vues (même composant, conservé par App).
 */
export default function FormatMetaPage({ format, archetype = null }) {
  const { data, loading } = useData(`/data/metagame/${format.slug}.json`, EMPTY)
  const { t, locale } = useLanguage()
  const [period, setPeriod] = useState(14)
  const [excludeBanned, setExcludeBanned] = useState(false) // par défaut, les bans ne comptent pas : on analyse tous les decks de la période
  // Recherche propre à chaque vue (archétypes / decks d'un archétype) : vidée en changeant de vue.
  const [search, setSearch] = useState({ archetype, q: '' })
  const query = search.archetype === archetype ? search.q : ''
  const setQuery = (q) => setSearch({ archetype, q })
  const [deck, setDeck] = useState(null)

  const rows = useMemo(() => {
    if (!data.updatedAt) return { list: [], total: 0 }
    // Arena : instantané déjà calculé, pas d'historique deck par deck.
    if (data.snapshot) {
      return { list: data.archetypes.map((a) => ({ ...a, trend: null })), total: data.archetypes.reduce((n, a) => n + a.count, 0), range: null }
    }
    const end = Date.parse(data.updatedAt.slice(0, 10)) + DAY
    const to = dayKey(end)
    const from = dayKey(end - period * DAY)
    const prevFrom = dayKey(end - 2 * period * DAY)
    const minDay = excludeBanned && data.banDate ? data.banDate.slice(0, 10) : ''
    const oldest = data.decks.reduce((m, d) => (d[0] < m ? d[0] : m), to)

    const now = shares(data.decks, from, to, minDay)
    const ref = shares(data.decks, dayKey(end - REF_DAYS * DAY), to, minDay)
    // Tendance seulement si la période précédente est entièrement couverte par les données.
    const prev = oldest <= prevFrom && prevFrom >= minDay ? shares(data.decks, prevFrom, from, minDay) : null

    const list = [...now.counts.entries()]
      .map(([a, count]) => {
        const share = (count / now.total) * 100
        const before = prev?.total ? ((prev.counts.get(a) || 0) / prev.total) * 100 : null
        const share30 = ref.total ? ((ref.counts.get(a) || 0) / ref.total) * 100 : null
        return { ...data.archetypes[a], index: a, count, share, share30, trend: before === null ? null : share - before }
      })
      .sort((a, b) => b.count - a.count)
    return { list, total: now.total, range: { from, to, minDay } }
  }, [data, period, excludeBanned])

  const q = query.trim().toLowerCase()
  const fmtDay = (day) => new Date(day).toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' })
  const banDate = data.banDate && new Date(data.banDate).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })

  // Vue archétype : ses decks sur la période, du plus récent au plus ancien.
  const archIndex = archetype === null ? -1 : data.archetypes.findIndex((a) => a.name === archetype)
  const arch = archIndex >= 0 ? data.archetypes[archIndex] : null
  const archRow = rows.list.find((r) => r.index === archIndex)
  const archDecks =
    !arch || !rows.range
      ? []
      : data.decks
          .filter(([day, a]) => a === archIndex && day >= rows.range.from && day < rows.range.to && day >= rows.range.minDay)
          .map(([day, , id, player, e, rank]) => {
            // Fichier pas encore ré-indexé : tournoi = simple nom, sans nombre de joueurs.
            const ev = data.events[e]
            const [, event = '', players = null] = Array.isArray(ev) ? ev : [null, ev || '']
            const url = `https://www.mtgtop8.com/event?e=${Array.isArray(ev) ? ev[0] : ''}&d=${id}`
            return { day, id, url, player, event, players, rank, crown: crownOf(rank, players) }
          })
          .filter((d) => !q || `${d.player} ${d.event}`.toLowerCase().includes(q))
          .sort((x, y) => y.day.localeCompare(x.day))

  const visible = q ? rows.list.filter((r) => r.name.toLowerCase().includes(q)) : rows.list
  const max = rows.list[0]?.share || 1

  return (
    <section className="articles-page">
      <Link to={arch ? `/metagame/${format.slug}` : '/metagame'} className="articles-page__back">
        <ArrowLeft size={16} /> {arch ? `${t.metagame.title} ${format.name}` : t.metagame.title}
      </Link>

      {arch ? (
        <header className="articles-page__header std-meta__header arch-head">
          {arch.art && <img src={arch.art} alt={arch.card || ''} className="arch-head__art" />}
          <div>
            <h1>{arch.name}</h1>
            <p>
              {format.name}
              {archRow && ` · ${archRow.share.toFixed(2)} % · ${t.deck.count(archRow.count)}`}
              {archRow && period !== REF_DAYS && archRow.share30 != null && ` · ${t.standardMeta.lastDays(REF_DAYS)} : ${archRow.share30.toFixed(2)} %`}
            </p>
          </div>
        </header>
      ) : (
        <header className="articles-page__header std-meta__header">
          <h1>
            {t.metagame.title} {format.name}
          </h1>
          <p>{data.snapshot ? t.standardMeta.subtitleArena : t.standardMeta.subtitle}</p>
        </header>
      )}

      {data.snapshot ? (
        <p className="std-meta__count">{t.standardMeta.snapshotNote(rows.total)}</p>
      ) : (
        <>
          <div className="std-meta__filters">
            <label>
              <span>{t.standardMeta.period}</span>
              <select value={period} onChange={(e) => setPeriod(Number(e.target.value))}>
                {PERIODS.map((p) => (
                  <option key={p} value={p}>
                    {t.standardMeta.lastDays(p)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>{t.standardMeta.bans}</span>
              <select value={excludeBanned ? 'exclude' : 'include'} onChange={(e) => setExcludeBanned(e.target.value === 'exclude')}>
                <option value="exclude">{t.standardMeta.excludeBanned}</option>
                <option value="include">{t.standardMeta.includeBanned}</option>
              </select>
            </label>
          </div>

          <p className="std-meta__count">
            {arch ? t.deck.count(archDecks.length) : t.standardMeta.deckCount(rows.total)}
            {excludeBanned && banDate && ` · ${t.standardMeta.sinceBan(banDate)}`}
          </p>
        </>
      )}

      <label className="std-meta__search">
        <Search size={16} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={arch ? t.deck.filterPlaceholder : t.standardMeta.filterPlaceholder}
        />
      </label>

      {loading && <p className="articles-page__status">{t.loading}</p>}

      {arch ? (
        <>
          {!archDecks.length && <p className="articles-page__status">{t.deck.none}</p>}
          {archDecks.length > 0 && <p className="articles-page__status">{t.deck.count(archDecks.length)}</p>}
          <ul className="deck-rows">
            {archDecks.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() =>
                    setDeck({ id: d.id, url: d.url, title: `${arch.name} · ${d.player || '?'}`, subtitle: [d.event, d.rank && t.deck.rank(d.rank), fmtDay(d.day)].filter(Boolean).join(' · ') })
                  }
                >
                  <span className="deck-rows__crown">
                    {d.crown && <Crown size={18} className={`crown crown--${d.crown}`} aria-label={t.deck.crowns[d.crown]} />}
                  </span>
                  <span className="deck-rows__date">{fmtDay(d.day)}</span>
                  <strong>{d.player || '—'}</strong>
                  <span className="deck-rows__event">
                    {d.event}
                    {d.players && <small> · {t.deck.players(d.players)}</small>}
                  </span>
                  <span className="deck-rows__rank">{d.rank && t.deck.rank(d.rank)}</span>
                  <ChevronRight size={16} className="deck-rows__go" />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          {!loading && !visible.length && <p className="articles-page__status">{data.updatedAt ? t.standardMeta.emptyPeriod : t.standardMeta.empty}</p>}
          <ol className="std-meta__list">
            {visible.map((r) => {
              const content = (
                <>
                  <span className="arch-card__rank">{rows.list.indexOf(r) + 1}</span>
                  <div className="arch-card__art">{r.art && <img src={r.art} alt={r.card || ''} loading="lazy" onError={(e) => e.currentTarget.remove()} />}</div>
                  <div className="arch-card__info">
                    <h3>{r.name}</h3>
                    <div className="arch-card__colors">
                      {r.colors.map((c) => (
                        <img key={c} src={`https://svgs.scryfall.io/card-symbols/${c}.svg`} alt={c} />
                      ))}
                    </div>
                  </div>
                  <div className="arch-card__share">
                    <strong>{r.share.toFixed(2)} %</strong>
                    <span className="arch-card__bar" style={{ width: `${(r.share / max) * 100}%` }} />
                    {period !== REF_DAYS && r.share30 !== null && r.share30 !== undefined && (
                      <small className="arch-card__ref">{t.standardMeta.lastDays(REF_DAYS)} : {r.share30.toFixed(2)} %</small>
                    )}
                  </div>
                  <div className={`arch-card__trend ${r.trend > 0 ? 'is-up' : r.trend < 0 ? 'is-down' : ''}`}>
                    {r.trend === null ? '–' : (
                      <>
                        {r.trend >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {r.trend > 0 ? '+' : ''}
                        {r.trend.toFixed(2)} pts
                      </>
                    )}
                  </div>
                  <div className="arch-card__decks">
                    {r.count} <small>{t.standardMeta.decks}</small>
                  </div>
                </>
              )
              return (
                <li key={r.name}>
                  {/* Arena (instantané) : pas de decks individuels, donc pas de lien */}
                  {r.index === undefined ? (
                    <div className="arch-card">{content}</div>
                  ) : (
                    <Link to={archPath(format.slug, r.name)} className="arch-card arch-card--link">
                      {content}
                    </Link>
                  )}
                </li>
              )
            })}
          </ol>
        </>
      )}

      {deck && <DeckModal key={deck.id} deck={deck} onClose={() => setDeck(null)} />}
    </section>
  )
}
