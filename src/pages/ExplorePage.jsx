import { useEffect, useMemo, useState } from 'react'
import { ArrowDownUp, Clock, Eye, Heart, ListFilter, MessageCircle, RotateCcw, Search } from 'lucide-react'
import { Link } from '../router/Router'
import Dialog from '../components/Dialog'
import DeckModal from '../components/DeckModal'
import Dropdown from '../components/Dropdown'
import { addComment, addView, deleteComment, toggleLike, useComments, useLikes, useViews } from '../data/community'
import { useDecks } from '../data/decks'
import { EMPTY_FILTER, DAY_MS, NEW_DAYS, SORTS, matchesDeck } from '../data/explore'
import { FORMATS } from '../data/formats'
import { matchesWords } from '../data/scryfall'
import { useProfile } from '../data/profile'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './DecksPage.css'
import './ExplorePage.css'

const PAGE = 24
const COLORS = ['W', 'U', 'B', 'R', 'G']
const symbol = (c) => `https://svgs.scryfall.io/card-symbols/${c}.svg`
const formatName = (key) => FORMATS.find(([k]) => k === key)?.[1]

/**
 * Fiche d'un deck pour la page « Decks ». Pour l'instant, seuls les decks créés dans ce navigateur existent ; quand le site sera en ligne,
 * les decks publics des autres utilisateurs arriveront ici avec la même forme (créateur, format, dates).
 */
const entry = (deck, profile, casual) => ({
  key: `own:${deck.id}`,
  id: deck.id,
  ts: Date.parse(deck.updated || deck.created) || 0,
  created: Date.parse(deck.created) || 0,
  title: deck.name,
  art: deck.art,
  colors: deck.colors || [],
  player: profile.name,
  emblem: profile.emblem || 'R',
  formatKey: deck.format,
  format: formatName(deck.format) || casual,
  own: true,
  text: deck.text,
  names: [...(deck.mainNames || []), ...(deck.sideNames || []), deck.commander].filter(Boolean).join(' '),
  isPublic: (deck.visibility || 'public') === 'public',
})

/** « Decks » : explorer les decks créés sur le site, avec recherche en direct, filtres, j'aime et commentaires. */
export default function ExplorePage() {
  const { t, locale } = useLanguage()
  const x = t.explore
  const profile = useProfile()
  const author = profile.name || t.profile.guest
  const own = useDecks()
  const likes = useLikes()
  const comments = useComments()
  const views = useViews()
  const [tab, setTab] = useState('all') // all | mine | liked
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(EMPTY_FILTER)
  const [draft, setDraft] = useState(EMPTY_FILTER)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sort, setSort] = useState('recent')
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState(null)
  // Heure courante, rafraîchie chaque minute pour les « il y a 8 minutes ».
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(id)
  }, [])

  const mine = useMemo(() => Object.values(own).map((d) => entry(d, { name: author, emblem: profile.emblem }, t.decks.casual)), [own, author, profile.emblem, t.decks.casual])
  const pool = tab === 'mine' ? mine : tab === 'liked' ? Object.values(likes).filter((d) => d.ts) : mine.filter((d) => d.isPublic)

  const results = useMemo(
    () => pool.filter((d) => matchesWords(query, d.title, d.player, d.format, d.names || '') && matchesDeck(d, filter)).sort(SORTS[sort]),
    [pool, query, filter, sort],
  )
  const active = Object.keys(EMPTY_FILTER).filter((k) => k !== 'colorMode' && JSON.stringify(filter[k]) !== JSON.stringify(EMPTY_FILTER[k])).length
  const dirty = Boolean(query) || active > 0
  const reset = () => {
    setFilter(EMPTY_FILTER)
    setDraft(EMPTY_FILTER)
    setQuery('')
    setShown(PAGE)
  }
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  const ago = (ts) => {
    const s = (ts - now) / 1000
    for (const [unit, size] of [['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]) if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit)
    return rtf.format(0, 'minute')
  }
  const openDeck = (d) => {
    addView(d.key)
    setOpen(d)
  }
  const sortOptions = Object.keys(SORTS).map((k) => ({ value: k, label: x.sorts[k] }))

  return (
    <section className="articles-page">
      <header className="xp-head">
        <h1>{x.title}</h1>
        <p>{x.subtitle}</p>
      </header>

      <div className="xp-bar">
        <div className="xp-tabs" role="tablist">
          {[
            ['all', x.tabs.all],
            ['mine', x.tabs.mine],
            ['liked', x.tabs.liked],
          ].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : ''} onClick={() => (setTab(id), setShown(PAGE))}>
              {id === 'liked' && <Heart size={14} fill={tab === id ? 'currentColor' : 'none'} />} {label}
              {id === 'liked' && <small>{Object.keys(likes).length}</small>}
            </button>
          ))}
        </div>

        <div className="xp-tools">
          <label className="collection-search decks-search xp-search">
            <Search size={16} />
            <input type="search" value={query} onChange={(e) => (setQuery(e.target.value), setShown(PAGE))} placeholder={x.search} aria-label={x.search} />
          </label>
          <button type="button" className={`decks-tool${active ? ' is-on' : ''}`} onClick={() => (setDraft(filter), setFiltersOpen(true))}>
            <ListFilter size={16} /> {x.filters}
            {active > 0 && <span className="decks-badge">{active}</span>}
          </button>
          <Dropdown className="xp-sort" label={x.sort} value={sort} onChange={setSort} options={sortOptions} align="end">
            <ArrowDownUp size={16} /> {x.sort}
          </Dropdown>
        </div>
      </div>

      <p className="xp-status" role="status">
        {x.showing(Math.min(shown, results.length), results.length, query.trim(), x.sorts[sort].toLowerCase())}
        {dirty && (
          <button type="button" onClick={reset}>
            <RotateCcw size={12} /> {x.reset}
          </button>
        )}
      </p>

      {!results.length && <p className="articles-page__status">{tab === 'liked' ? x.noLiked : tab === 'mine' ? x.noMine : dirty ? x.none : x.noneYet}</p>}
      {tab !== 'liked' && !mine.length && (
        <Link to="/deckbuilding" className="decks-cta xp-cta">
          {x.goBuild}
        </Link>
      )}

      <ul className="xp-grid">
        {results.slice(0, shown).map((d) => {
          const liked = Boolean(likes[d.key])
          const isNew = now - d.created < NEW_DAYS * DAY_MS
          return (
            <li key={d.key} className="xp-card">
              <button type="button" className="xp-tile" onClick={() => openDeck(d)} style={d.art ? { '--art': `url(${d.art})` } : undefined} aria-label={`${d.title} — ${d.player}`}>
                {isNew && <span className="xp-tile__new">{x.isNew}</span>}
                <strong>{d.title}</strong>
                <em>{d.format}</em>
                <span className="xp-tile__colors">
                  {d.colors.map((c) => (
                    <img key={c} src={symbol(c)} alt={c} />
                  ))}
                </span>
              </button>
              <div className="xp-stats">
                <span title={x.comments}>
                  <MessageCircle size={14} /> {comments[d.key]?.length || 0}
                </span>
                <button type="button" className={liked ? 'is-on' : ''} onClick={() => toggleLike(d)} aria-pressed={liked} title={liked ? x.unlike : x.like}>
                  <Heart size={14} fill={liked ? 'currentColor' : 'none'} /> {liked ? 1 : 0}
                </button>
                <span title={x.views}>
                  <Eye size={14} /> {views[d.key] || 0}
                </span>
              </div>
              <div className="xp-creator">
                <span>
                  <img src={symbol(d.emblem || 'R')} alt="" />
                  {d.player}
                </span>
                <time dateTime={new Date(d.ts).toISOString()} title={new Date(d.ts).toLocaleString()}>
                  <Clock size={12} /> {ago(d.ts)}
                </time>
              </div>
            </li>
          )
        })}
      </ul>

      {results.length > shown && (
        <button type="button" className="decks-ghost xp-more" onClick={() => setShown(shown + PAGE)}>
          {x.more(results.length - shown)}
        </button>
      )}

      {filtersOpen && (
        <Dialog title={x.filters} onClose={() => setFiltersOpen(false)} closeLabel={t.cardModal.close}>
          <form
            className="decks-form"
            onSubmit={(e) => {
              e.preventDefault()
              setFilter(draft)
              setShown(PAGE)
              e.currentTarget.closest('dialog')?.close()
            }}
          >
            <div className="xp-field">
              <span>{x.fields.format}</span>
              <Dropdown
                className="xp-dd"
                label={x.fields.format}
                value={draft.format}
                onChange={(v) => setDraft({ ...draft, format: v })}
                options={[{ value: '', label: x.allFormats }, ...FORMATS.map(([k, label]) => ({ value: k, label })), { value: 'casual', label: t.decks.casual }]}
              />
            </div>
            <label>
              <span>{x.fields.player}</span>
              <input type="search" value={draft.player} onChange={(e) => setDraft({ ...draft, player: e.target.value })} />
            </label>
            <div className="xp-field">
              <span>{x.fields.colors}</span>
              <div className="xp-colors">
                {COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={draft.colors.includes(c) ? 'is-on' : ''}
                    aria-pressed={draft.colors.includes(c)}
                    onClick={() => setDraft({ ...draft, colors: draft.colors.includes(c) ? draft.colors.filter((v) => v !== c) : [...draft.colors, c] })}
                  >
                    <img src={symbol(c)} alt={c} />
                  </button>
                ))}
                <Dropdown
                  className="xp-dd xp-dd--small"
                  label={x.fields.colorMode}
                  value={draft.colorMode}
                  onChange={(v) => setDraft({ ...draft, colorMode: v })}
                  options={[
                    { value: 'include', label: x.colorModes.include },
                    { value: 'exact', label: x.colorModes.exact },
                  ]}
                />
              </div>
            </div>
            <div className="xp-field">
              <span>{x.fields.period}</span>
              <Dropdown
                className="xp-dd"
                label={x.fields.period}
                value={String(draft.days)}
                onChange={(v) => setDraft({ ...draft, days: Number(v) })}
                options={[0, 1, 7, 30, 90, 365].map((d) => ({ value: String(d), label: d ? x.days(d) : x.anyTime }))}
              />
            </div>
            <footer className="decks-form__foot">
              <button type="button" className="decks-ghost" onClick={() => setDraft(EMPTY_FILTER)}>
                {x.reset}
              </button>
              <button type="submit" className="decks-cta">
                {x.apply}
              </button>
            </footer>
          </form>
        </Dialog>
      )}

      {open && (
        <DeckModal key={open.key} deck={{ text: open.text, title: open.title, subtitle: `${open.format} · ${open.player}` }} onClose={() => setOpen(null)}>
          <Community deck={open} author={author} locale={locale} />
        </DeckModal>
      )}
    </section>
  )
}

/** J'aime et commentaires d'un deck, affichés sous sa decklist. */
function Community({ deck, author, locale }) {
  const { t } = useLanguage()
  const x = t.explore
  const likes = useLikes()
  const list = useComments()[deck.key] || []
  const [text, setText] = useState('')
  const liked = Boolean(likes[deck.key])
  const when = (ts) => new Date(ts).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' })

  return (
    <section className="xp-community">
      <div className="xp-community__head">
        <h3>
          <MessageCircle size={18} /> {x.comments} <span>{list.length}</span>
        </h3>
        <button type="button" className={`xp-like${liked ? ' is-on' : ''}`} onClick={() => toggleLike(deck)} aria-pressed={liked}>
          <Heart size={16} fill={liked ? 'currentColor' : 'none'} /> {liked ? x.liked : x.like}
        </button>
        {deck.own && (
          <Link to={`/decks/${deck.id}`} className="xp-community__edit">
            {x.openBuilder}
          </Link>
        )}
      </div>

      <form
        className="xp-community__form"
        onSubmit={(e) => {
          e.preventDefault()
          addComment(deck.key, author, text)
          setText('')
        }}
      >
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={x.commentPlaceholder} rows={2} maxLength={1000} aria-label={x.commentPlaceholder} />
        <button type="submit" className="decks-cta" disabled={!text.trim()}>
          {x.post}
        </button>
      </form>

      {list.length === 0 ? (
        <p className="xp-community__empty">{x.noComments}</p>
      ) : (
        <ul className="xp-community__list">
          {[...list].reverse().map((c) => (
            <li key={c.id}>
              <header>
                <strong>{c.author}</strong>
                <time>{when(c.ts)}</time>
                <button type="button" onClick={() => deleteComment(deck.key, c.id)} aria-label={x.deleteComment} title={x.deleteComment}>
                  ×
                </button>
              </header>
              <p>{c.text}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
