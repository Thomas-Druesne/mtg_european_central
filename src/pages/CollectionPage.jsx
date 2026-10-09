import { useEffect, useState } from 'react'
import { ArrowDownWideNarrow, Coins, ArrowLeft, ArrowUpNarrowWide, Download, LayoutGrid, List, PlusCircle, RotateCcw, Search, SlidersHorizontal } from 'lucide-react'
import { Link } from '../router/Router'
import SpoilerGrid from '../components/SpoilerGrid'
import CardModal from '../components/CardModal'
import ManaSymbols from '../components/ManaSymbols'
import { refreshOwned, useOwned } from '../data/collection'
import { EMPTY_FILTER, TYPE_KEYS, matchesFilter } from '../data/cardFilter'
import { FORMATS } from '../data/formats'
import { useLanguage } from '../i18n/LanguageContext'
import './ArticlesPage.css'
import './CollectionPage.css'
import './DecksPage.css'

const SYMBOLS = ['W', 'U', 'B', 'R', 'G', 'C']
const RARITIES = ['common', 'uncommon', 'rare', 'mythic']
// Hoarding Dragon
const EMPTY_ART = 'https://cards.scryfall.io/art_crop/front/c/3/c3a35b3b-0c92-4b40-8210-86a5b5f275eb.jpg?1783908925'
const sorted = (values) => [...new Set(values)].filter(Boolean).sort((a, b) => a.localeCompare(b))

// Cartes cochées « possédées », filtrables en direct et triées par date de sortie.
export default function CollectionPage() {
  const { t, locale } = useLanguage()
  const l = t.collection.filters
  const owned = useOwned()
  const [f, setF] = useState(EMPTY_FILTER)
  const [newestFirst, setNewestFirst] = useState(true)
  const [view, setView] = useState('grid')
  const [open, setOpen] = useState(null)
  const [filtersOpen, setFiltersOpen] = useState(false)

  // Fiches d'avant l'ajout du coût, du texte, de la force… : complétées une fois depuis Scryfall.
  useEffect(() => {
    refreshOwned()
  }, [])

  const set = (key, value) => setF((prev) => ({ ...prev, [key]: value }))
  const toggle = (key, value) => setF((prev) => ({ ...prev, [key]: prev[key].includes(value) ? prev[key].filter((v) => v !== value) : [...prev[key], value] }))
  const setRange = (key, part, value) => setF((prev) => ({ ...prev, [key]: { ...prev[key], [part]: value } }))

  const cards = Object.values(owned)
  // Suggestions des barres de recherche, tirées des cartes possédées.
  const suggest = {
    set: sorted(cards.map((c) => c.setName)),
    type: sorted(cards.flatMap((c) => c.type.split(/[\s—/]+/))),
    keyword: sorted(cards.flatMap((c) => c.keywords)),
  }

  // Sets possédés pour le menu « Tous les sets », du plus récent au plus ancien.
  const ownedSets = [...new Map(cards.map((c) => [c.set, c])).values()].sort((a, b) => b.released.localeCompare(a.released))
  // Filtres avancés actifs (hors recherche, set et couleurs, déjà visibles dans la barre).
  const active = Object.keys(EMPTY_FILTER).filter((k) => !['name', 'setCode', 'colors'].includes(k) && JSON.stringify(f[k]) !== JSON.stringify(EMPTY_FILTER[k])).length
  // Liste texte téléchargeable (« 1 Nom (SET) numéro »), importable dans la plupart des sites de decks.
  const exportList = () => {
    const text = cards.map((c) => `1 ${c.name} (${c.set.toUpperCase()}) ${c.number}`).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }))
    a.download = 'collection.txt'
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const visible = cards
    .filter((c) => matchesFilter(c, f))
    .sort((a, b) => {
      const order = a.released.localeCompare(b.released) || a.set.localeCompare(b.set) || a.number.localeCompare(b.number, undefined, { numeric: true })
      return newestFirst ? -order : order
    })

  const textField = (key) => (
    <label className="coll-field">
      <span>{l[key]}</span>
      <input type="search" list={suggest[key] && `coll-${key}`} value={f[key]} onChange={(e) => set(key, e.target.value)} placeholder={l.any} />
      {suggest[key] && (
        <datalist id={`coll-${key}`}>
          {suggest[key].map((v) => (
            <option key={v} value={v} />
          ))}
        </datalist>
      )}
    </label>
  )
  const symbolChips = (key) =>
    SYMBOLS.map((s) => (
      <button key={s} type="button" className={`coll-chip ${f[key].includes(s) ? 'is-on' : ''}`} onClick={() => toggle(key, s)} aria-pressed={f[key].includes(s)}>
        <img src={`https://svgs.scryfall.io/card-symbols/${s}.svg`} alt={s} />
      </button>
    ))
  const range = (key) => (
    <div className="coll-range">
      {['eq', 'min', 'max'].map((part) => (
        <label key={part}>
          <span>{l[part]}</span>
          <input type="number" value={f[key][part]} onChange={(e) => setRange(key, part, e.target.value)} />
        </label>
      ))}
    </div>
  )
  const check = (checked, onChange, label) => (
    <label className="coll-check">
      <input type="checkbox" checked={checked} onChange={onChange} /> {label}
    </label>
  )
  const radios = (key, options) => (
    <div className="coll-radios">
      {options.map((o) => (
        <label key={o} className="coll-check">
          <input type="radio" name={key} checked={f[key] === o} onChange={() => set(key, o)} /> {l.modes[o]}
        </label>
      ))}
    </div>
  )

  const panel = (title, wide, body) => (
    <section className={`coll-panel ${wide ? 'coll-panel--wide' : ''}`}>
      <h3>{title}</h3>
      <div className="coll-panel__body">{body}</div>
    </section>
  )

  return (
    <section className="articles-page">
      <Link to="/" className="articles-page__back">
        <ArrowLeft size={16} /> {t.backHome}
      </Link>

      <header className="decks-head coll-head">
        <div>
          <h1>{t.nav.collection}</h1>
          <span className="decks-new-row">
            <Link to="/cards" className="decks-new">
              <PlusCircle size={16} /> {t.collection.addCards}
            </Link>
            {cards.length > 0 && (
              <button type="button" className="decks-new" onClick={exportList}>
                <Download size={16} /> {t.collection.export}
              </button>
            )}
          </span>
        </div>
      </header>

      <div className="coll-toolbar">
        <select className="decks-tool" value={f.setCode} onChange={(e) => set('setCode', e.target.value)} aria-label={l.set}>
          <option value="">{t.collection.anySet}</option>
          {ownedSets.map((c) => (
            <option key={c.set} value={c.set}>
              {c.setName}
            </option>
          ))}
        </select>
        <div className="coll-chips">{symbolChips('colors')}</div>
        <button type="button" className={`decks-tool${filtersOpen ? ' is-on' : ''}`} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}>
          <SlidersHorizontal size={16} /> {t.decks.filters}
          {active > 0 && <span className="decks-badge">{active}</span>}
        </button>
        <label className="collection-search decks-search coll-name">
          <Search size={16} />
          <input type="search" value={f.name} onChange={(e) => set('name', e.target.value)} placeholder={t.collection.searchCards} />
        </label>
      </div>

      {/* Filtres avancés derrière le bouton « Filtres » : 3 étages repliables */}
      {filtersOpen && (
      <div className="coll-filters">
      <details className="coll-row" open>
        <summary>
          {l.search} · {l.mana} · {l.colors}
        </summary>
        <div className="coll-panels">
          {panel(l.search, true, (
            <>
              <div className="coll-fields">
                {textField('set')}
                {textField('type')}
                {textField('keyword')}
                <label className="coll-field">
                  <span>{l.text}</span>
                  <input type="search" value={f.text} onChange={(e) => set('text', e.target.value)} placeholder={l.any} />
                </label>
              </div>
              {check(f.noText, (e) => set('noText', e.target.checked), l.noText)}
            </>
          ))}
          {panel(l.mana, false, (
            <>
              <span className="coll-sub">{l.costMust}</span>
              <div className="coll-chips">{symbolChips('costMust')}</div>
              <span className="coll-sub">{l.costMay}</span>
              <div className="coll-chips">{symbolChips('costMay')}</div>
              <label className="coll-field">
                <span>{l.costExact}</span>
                <input type="search" value={f.costExact} onChange={(e) => set('costExact', e.target.value)} placeholder="2UU" />
              </label>
            </>
          ))}
          {panel(l.colors, false, (
            <>
              <div className="coll-chips">{symbolChips('colors')}</div>
              {radios('colorMode', ['any', 'all', 'only'])}
              {check(f.identity, (e) => set('identity', e.target.checked), l.identity)}
            </>
          ))}
        </div>
      </details>

      <details className="coll-row" open>
        <summary>
          {l.types} · {l.mv} · {l.rarity}
        </summary>
        <div className="coll-panels">
          {panel(l.types, true, (
            <>
              <div className="coll-types">
                {TYPE_KEYS.map((k) => (
                  <span key={k}>{check(f.types.includes(k), () => toggle('types', k), l.typeNames[k])}</span>
                ))}
              </div>
              {radios('typeMode', ['any', 'all'])}
            </>
          ))}
          {panel(l.mv, false, (
            <>
              {range('mv')}
              <div className="coll-radios">
                {['even', 'odd'].map((p) => (
                  <span key={p}>{check(f.parity === p, () => set('parity', f.parity === p ? '' : p), l[p])}</span>
                ))}
              </div>
            </>
          ))}
          {panel(l.rarity, false, (
            <div className="coll-types">
              {RARITIES.map((r) => (
                <span key={r}>{check(f.rarities.includes(r), () => toggle('rarities', r), t.cardModal.rarity[r])}</span>
              ))}
            </div>
          ))}
        </div>
      </details>

      <details className="coll-row" open>
        <summary>
          {l.power} · {l.toughness} · {l.formats}
        </summary>
        <div className="coll-panels">
          {panel(l.power, false, (
            <>
              {range('power')}
              {check(f.powerStar, (e) => set('powerStar', e.target.checked), l.star)}
            </>
          ))}
          {panel(l.toughness, false, (
            <>
              {range('toughness')}
              {check(f.toughnessStar, (e) => set('toughnessStar', e.target.checked), l.star)}
            </>
          ))}
          {panel(l.formats, true, (
            <div className="coll-chips">
              {FORMATS.map(([key, label]) => (
                <button key={key} type="button" className={`coll-chip coll-chip--text ${f.formats.includes(key) ? 'is-on' : ''}`} onClick={() => toggle('formats', key)} aria-pressed={f.formats.includes(key)}>
                  {label}
                </button>
              ))}
            </div>
          ))}
        </div>
      </details>
      </div>
      )}

      {cards.length > 0 && (
      <div className="coll-bar">
        <span>{t.collection.cardCount(visible.length)}</span>
        <button type="button" onClick={() => setView(view === 'grid' ? 'list' : 'grid')}>
          {view === 'grid' ? <List size={16} /> : <LayoutGrid size={16} />}
          {view === 'grid' ? l.list : l.grid}
        </button>
        <button type="button" onClick={() => setNewestFirst(!newestFirst)}>
          {newestFirst ? <ArrowDownWideNarrow size={16} /> : <ArrowUpNarrowWide size={16} />}
          {newestFirst ? t.collection.newest : t.collection.oldest}
        </button>
        <button type="button" onClick={() => setF(EMPTY_FILTER)}>
          <RotateCcw size={16} /> {t.collection.reset}
        </button>
      </div>
      )}

      {!cards.length && (
        <div className="decks-empty">
          <div className="decks-empty__ghosts coll-ghosts" aria-hidden="true">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} />
            ))}
          </div>
          <div className="decks-empty__body">
            <img src={EMPTY_ART} alt="" />
            <h2>{t.collection.emptyTitle}</h2>
            <p>{t.collection.emptyMine}</p>
            <Link to="/cards" className="decks-cta">
              {t.collection.addCards}
            </Link>
          </div>
        </div>
      )}
      {cards.length > 0 && !visible.length && <p className="articles-page__status">{t.collection.noMatch}</p>}

      {view === 'grid' ? (
        <SpoilerGrid cards={visible} showSet />
      ) : (
        visible.length > 0 && (
          <div className="coll-table-wrap">
            <table className="coll-table">
              <thead>
                <tr>
                  <th>{l.name}</th>
                  <th>{l.cost}</th>
                  <th>{l.type}</th>
                  <th>{l.set}</th>
                  <th>{l.rarity}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((c, i) => (
                  <tr key={c.id} onClick={() => setOpen({ list: visible, index: i })} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setOpen({ list: visible, index: i })}>
                    <td>
                      <strong>{c.name}</strong>
                    </td>
                    <td className="coll-table__cost">{c.manaCost && <ManaSymbols text={c.manaCost} />}</td>
                    <td>{c.type}</td>
                    <td>
                      {c.setName} <small>#{c.number}</small>
                    </td>
                    <td>{t.cardModal.rarity[c.rarity] || c.rarity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}
      {/* Totaux de toute la collection, recalculés à chaque carte ajoutée ou retirée */}
      <footer className="coll-totals">
        <strong>
          {t.collection.totals}
          <sup>*</sup> :
        </strong>
        <span>
          <Coins size={16} /> {cards.reduce((sum, c) => sum + (c.eur || 0), 0).toLocaleString(locale, { style: 'currency', currency: 'EUR' })}
        </span>
        <span>{t.collection.cardCount(cards.length)}</span>
        {RARITIES.map((r) => (
          <span key={r}>{t.collection.rarityCount[r](cards.filter((c) => c.rarity === r).length)}</span>
        ))}
        <small>* {t.collection.totalsNote}</small>
      </footer>

      {open && <CardModal cards={open.list} index={open.index} onChange={(index) => setOpen({ ...open, index })} onClose={() => setOpen(null)} />}
    </section>
  )
}
